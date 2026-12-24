# Local speech behind an interface

## 5-minute revision card

**Key rules**

- The backend makes speech with voices **on this computer**: Windows SAPI, eSpeak NG on Linux, optionally Piper (a neural voice on the CPU). No hosted service, no key.
- Every engine fits one **interface**: `synthesize(text) -> WAV bytes`. A **fake** makes one tone per word, so tests are fast and need no voice.
- System programs are called with a **list of arguments** and the text on **stdin** (or a temporary file). Never a shell string with the text in it.
- The same request returns the sound **and** an **envelope**: how far the mouth is open every 25 ms, 0 to 1.
- The envelope: RMS loudness per window, a noise **gate**, normalised by a robust reference, then a **fast attack, slower release** filter.

**3 gotchas**

- Normalising by the loudest frame: one click makes everything else look quiet. Use a high percentile.
- Forgetting a timeout on the subprocess: a stuck voice holds a server worker forever.
- Testing with the real voice: slow, different on every computer, and missing in CI.

**3 interview one-liners**

- *Why an interface for one engine?* Platforms differ and tests need a fake; the route should not care which.
- *What is command injection?* User text ends up as part of a command the shell runs. Pass arguments as a list and data on stdin.
- *What is RMS?* The square root of the mean of the squared samples: a measure of loudness.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **dubbing studio**. The actor (the engine) reads the script into a microphone. Which actor does not matter to the director, only that they deliver a recording. A sound engineer (the envelope) marks how loud each moment is, so the animator knows when to open the mouth. For rehearsals, a stand-in hums the lines.

## How THREE-DIMENSION does it

M3 (commit `827131a`, "speaking: local Windows SAPI voices, lip sync from audio clock, blinking, talking beats"), then:

- PR #19 (23 Dec): eSpeak NG on Linux and optional **Piper** voices, each in its own process (`backend/tools/espeak_worker.py`, `piper_worker.py`), Piper in its own environment.
- `e47294e` (PR #2): lips follow the **mouth shapes the voice reports** (visemes) and meet for p, b and m (`backend/app/visemes.py`). The envelope stays as the fallback.
- `b7fd46f`: a natural female voice for the female body (Kristin, public domain), with her lip timing corrected by 40 ms.

```text
backend/app/tts.py       SpeechEngine protocol, SapiEngine, EspeakEngine, PiperEngine, FakeSpeechEngine, make_wav
backend/app/lipsync.py   read_wav, compute_envelope, classify_shapes (rest, aa, oo, ee from the spectral centroid)
backend/app/visemes.py   mouth_track: the voice's own viseme times -> mouth open and width per frame
backend/app/beats.py     compute_beats: where a hand gesture fits the words
backend/app/speech.py    GET /api/speech/voices, POST /api/speech, GET /api/speech/{id}/audio, DELETE
```

The docstring of `tts.py` states the safety rule: *Text is never interpolated into a command line: it goes to PowerShell through a temporary file, and the voice and output path through environment variables, so nothing a user types can be executed.*

The docs also record choices **not** made, with reasons: Piper was first left out because a voice's licence could not be confirmed (several Piper voices are non-commercial; Joe is CC0, Kristin public domain). Write down what you rejected and why; it saves the next person a day.

## Stage 1: `engines.py`

```python
"""Speech engines behind one small interface. FakeEngine is what the tests use; EspeakEngine uses eSpeak NG if it is installed."""
import io
import math
import re
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Protocol

SAMPLE_RATE = 22050


class SpeechUnavailable(RuntimeError):
    """No voice can be made on this computer. The message says what to do."""


class SpeechEngine(Protocol):
    name: str

    def synthesize(self, text: str) -> bytes: ...  # 16-bit mono WAV


def make_wav(samples: list[float], rate: int = SAMPLE_RATE) -> bytes:
    """Samples in -1..1 -> the bytes of a 16-bit mono WAV file."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(int(max(-1.0, min(1.0, s)) * 32767).to_bytes(2, "little", signed=True) for s in samples))
    return buf.getvalue()


class FakeEngine:
    """Speech-like sound without speech: one tone per word, a pause after punctuation. Fast, and the same every time."""

    name = "fake"

    def __init__(self):
        self.calls: list[str] = []

    def synthesize(self, text: str) -> bytes:
        self.calls.append(text)
        out = [0.0] * int(0.05 * SAMPLE_RATE)
        for word in re.findall(r"\S+", text):
            letters = re.sub(r"\W", "", word) or "a"
            dur = 0.06 * len(letters) + 0.08
            freq = 300 + (ord(letters[0].lower()) % 10) * 60
            n = int(dur * SAMPLE_RATE)
            out += [0.5 * math.sin(2 * math.pi * freq * i / SAMPLE_RATE) * min(1.0, i / 441, (n - i) / 441) for i in range(n)]
            pause = 0.05 + (0.35 if word[-1] in ".!?" else 0.18 if word[-1] in ",;:" else 0)
            out += [0.0] * int(pause * SAMPLE_RATE)
        return make_wav(out)


class EspeakEngine:
    """eSpeak NG (sudo apt install espeak-ng on Ubuntu; there is a Windows installer too)."""

    name = "espeak"

    def __init__(self):
        self.exe = shutil.which("espeak-ng") or shutil.which("espeak")

    def synthesize(self, text: str) -> bytes:
        if not self.exe:
            raise SpeechUnavailable("eSpeak NG is not installed. Install it, or set SPEECH_ENGINE=fake.")
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "speech.wav"
            # A list of arguments, never one string: nothing in the text can become a command. The text goes in on stdin.
            subprocess.run([self.exe, "-w", str(out), "--stdin"], input=text, text=True, check=True, timeout=30, capture_output=True)
            return out.read_bytes()
```

`EspeakEngine` is optional and was not needed by the tests. It was not run while this lesson was written; if `espeak-ng` is installed, try it and see the envelope of a real voice.

## Stage 2: `lipsync.py`

```python
"""How far the mouth is open, from the loudness of the sound: one value per 25 ms, 0..1. Standard library only."""
import io
import math
import wave

FRAME_MS = 25
ATTACK_MS, RELEASE_MS = 35.0, 70.0  # the mouth opens quickly and closes a little slower
FLOOR = 0.004  # quieter than this is silence
GATE = 0.08  # after normalising, below this counts as closed


def read_wav(data: bytes) -> tuple[list[float], int]:
    with wave.open(io.BytesIO(data)) as w:
        if w.getsampwidth() != 2 or w.getnchannels() != 1:
            raise ValueError("Only 16-bit mono WAV is supported.")
        rate, raw = w.getframerate(), w.readframes(w.getnframes())
    samples = [int.from_bytes(raw[i:i + 2], "little", signed=True) / 32768 for i in range(0, len(raw), 2)]
    return samples, rate


def compute_envelope(samples: list[float], rate: int, frame_ms: float = FRAME_MS) -> list[float]:
    hop = max(1, round(rate * frame_ms / 1000))
    frames = [samples[i:i + hop] for i in range(0, len(samples), hop)]
    rms = [math.sqrt(sum(s * s for s in f) / hop) for f in frames]
    voiced = sorted(r for r in rms if r > FLOOR)
    if not voiced:
        return [0.0] * len(frames)
    ref = voiced[min(len(voiced) - 1, int(0.95 * len(voiced)))]  # loud, but not the single loudest pop
    up, down = 1 - math.exp(-frame_ms / ATTACK_MS), 1 - math.exp(-frame_ms / RELEASE_MS)
    out, y = [], 0.0
    for r in rms:
        v = 0.0 if r <= FLOOR else min(r / ref, 1.2)
        v = max(0.0, min(1.0, (v - GATE) / (1 - GATE))) ** 0.8
        y += (up if v > y else down) * (v - y)
        out.append(round(min(1.0, y), 3))
    return out
```

This is THREE-DIMENSION's `compute_envelope` without numpy. Step by step:

1. Cut the sound into 25 ms windows and take the RMS of each.
2. Ignore near-silence (`FLOOR`, about -48 dBFS).
3. Divide by the 95th percentile of the voiced windows: loud and quiet recordings give the same range, and one pop does not flatten the rest.
4. Gate (below 0.08 is closed) and a gentle curve (`** 0.8`), so quiet speech still moves the mouth.
5. Smooth with a fast attack (35 ms) and a slower release (70 ms).

## Stage 3: `app.py` and `test_api.py`

```python
"""POST /api/speech {"text": "..."} -> {"engine", "frame_ms", "duration", "envelope"}"""
import os
import re

from fastapi import Depends, FastAPI
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from engines import EspeakEngine, FakeEngine, SpeechEngine, SpeechUnavailable
from lipsync import FRAME_MS, compute_envelope, read_wav

app = FastAPI(title="speech-lab")


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


def get_engine() -> SpeechEngine:
    return EspeakEngine() if os.environ.get("SPEECH_ENGINE") == "espeak" else FakeEngine()


def error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


@app.post("/api/speech")
def speech(req: SpeechRequest, engine: SpeechEngine = Depends(get_engine)):
    if not re.search(r"\w", req.text):
        return error(422, "nothing_to_say", "There is nothing to say in that text.")
    try:
        wav = engine.synthesize(req.text)
    except SpeechUnavailable as e:
        return error(503, "speech_unavailable", str(e))
    samples, rate = read_wav(wav)
    return {"engine": engine.name, "frame_ms": FRAME_MS, "duration": round(len(samples) / rate, 3),
            "envelope": compute_envelope(samples, rate)}
```

```python
from fastapi.testclient import TestClient

from app import app, get_engine
from engines import FakeEngine, SpeechUnavailable, make_wav
from lipsync import compute_envelope

fake = FakeEngine()
app.dependency_overrides[get_engine] = lambda: fake
client = TestClient(app)


def test_speech_gives_an_envelope():
    r = client.post("/api/speech", json={"text": "Hello there. How are you?"})
    assert r.status_code == 200
    body = r.json()
    assert body["engine"] == "fake" and body["frame_ms"] == 25
    assert abs(len(body["envelope"]) - body["duration"] * 40) <= 1  # one value per 25 ms
    assert all(0 <= v <= 1 for v in body["envelope"])
    assert max(body["envelope"]) > 0.8


def test_the_engine_gets_the_text():
    client.post("/api/speech", json={"text": "Just checking"})
    assert fake.calls[-1] == "Just checking"


def test_empty_and_too_long_are_refused():
    assert client.post("/api/speech", json={"text": ""}).status_code == 422
    assert client.post("/api/speech", json={"text": "a" * 1001}).status_code == 422


def test_punctuation_only_is_nothing_to_say():
    r = client.post("/api/speech", json={"text": "?!"})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "nothing_to_say"


def test_no_engine_is_a_503_with_a_message():
    class Broken:
        name = "broken"

        def synthesize(self, text):
            raise SpeechUnavailable("Install eSpeak NG.")

    app.dependency_overrides[get_engine] = lambda: Broken()
    try:
        r = client.post("/api/speech", json={"text": "hi"})
    finally:
        app.dependency_overrides[get_engine] = lambda: fake
    assert r.status_code == 503
    assert r.json() == {"error": {"code": "speech_unavailable", "message": "Install eSpeak NG."}}


def test_silence_keeps_the_mouth_shut():
    env = compute_envelope([0.0] * 22050, 22050)  # one second
    assert len(env) >= 40 and max(env) == 0.0


def test_the_mouth_opens_fast_and_closes_slower():
    loud = [0.5] * 2205  # 100 ms
    env = compute_envelope([0.0] * 2205 + loud + [0.0] * 4410, 22050)
    opening = env[4:8]
    closing = env[8:]
    assert opening[-1] > 0.9
    assert closing[1] > 0.4  # 50 ms after the sound stopped it is still half open


def test_make_wav_round_trips():
    from lipsync import read_wav
    samples, rate = read_wav(make_wav([0.0, 0.5, -0.5]))
    assert rate == 22050 and len(samples) == 3
```

## Common mistakes

- `shell=True` "just for now". It stays.
- Returning a 500 when no voice is installed. That is not a bug in your code: say 503 and what to install.
- Storing speech audio in the repository or a public folder. THREE-DIMENSION keeps it under `storage/` (git-ignored) and deletes it on request.
- Sending the envelope at 60 values a second. 25 ms (40 a second) is plenty; the page interpolates.

## Interview questions

**1. How would you add a second TTS engine?**
Write a class with the same `synthesize` method, pick it in `get_engine` from settings, and run the same API tests against it once by hand. No route changes.

**2. Why is an envelope enough for lip sync, and when is it not?**
Loudness tells when the mouth is open; it cannot tell a closed "m" from an open "a". THREE-DIMENSION uses the voice's own viseme timings when the engine reports them.

**3. What does `dependency_overrides` do?**
It replaces a dependency (here the engine) for the app while tests run, without changing the route's code.

**4. Why a timeout on `subprocess.run`?**
An external program can hang; a timeout turns that into an error you can report instead of a stuck request.
