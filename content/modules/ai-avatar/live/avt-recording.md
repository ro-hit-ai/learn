# Recording the stage to MP4 in the browser

## 5-minute revision card

**Key rules**

- Everything happens **in the page**: WebCodecs (`VideoEncoder`, `AudioEncoder`) encodes H.264 and AAC (Opus where the browser has no AAC encoder), and a small writer builds the **MP4** with its index first. Nothing is uploaded; the video stays in memory until saved.
- **Frame by frame** (a spoken text): each picture is given its time `n / 30` s, the mouth and body are moved to that time, and the next picture waits for the encoder. Slow computers take longer but **drop nothing**.
- **Live** (the round Record button): pictures get the time they were drawn, are **skipped** when the encoder is behind, and the result says so.
- Every feature reports its sound through **hooks** (`recordAudio`, `recordStream`); the recorder **mixes** them at the moment they were heard.
- An MP4 stores frame durations as **runs** of equal values, so ten minutes at a steady 30 frames a second is one entry.

**3 gotchas**

- `MediaRecorder` looks easier, but in Chrome its MP4 encoder froze the picture for 2 to 5 seconds at the start. That is why THREE-DIMENSION wrote its own.
- Resizing the canvas mid-recording clears it. The stage gets a fixed output size while recording.
- Recording the loudspeaker's sound: it carries the delay and the room. Read the voice file again and put it at its place.

**3 interview one-liners**

- *What is WebCodecs?* Low-level access to the browser's audio and video encoders and decoders, frame by frame.
- *Why put the MP4 index first?* Players can start playing without reading the whole file ("fast start").
- *Rendering versus capturing?* Rendering sets the time of each frame (exact, any speed); capturing records real time (may drop frames).

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

**Stop-motion against a live TV broadcast.** Stop-motion moves the puppet, takes one photo, moves it again: as slow as you like, every frame perfect. A live broadcast records whatever happens; if the camera stutters, that moment is lost. THREE-DIMENSION does both, and knows which it is doing.

## How THREE-DIMENSION does it

M4 (`b43e707`, 19 Dec): "Recording to video: spoken text drawn frame by frame, or the stage live, to an MP4 with sound made in the browser". Then PR #32 (record anything on the stage, hooks for other features), `7f48a38` (Opus where Chrome on Linux has no AAC encoder), `94ad45a` (the sound begins with the file's first picture), PR #36 (the conversation's voices, the other people in a live room and the microphone go into the video).

```text
frontend/src/record/recorder.js  FORMATS (720p default: an integrated chip draws and encodes at once), FPS = 30, MAX_SECONDS = 600,
                                 video config with fallbacks over three H.264 profiles, the sound mix, the median start
frontend/src/record/mp4.js       boxes (ftyp, moov, mdat), runs() for the stts table, the index first
frontend/src/record/hooks.js     recordAudio(audio, {delay}), recordStream(stream), onRecording(fn), startLiveRecording()
frontend/src/record/capture.js   an audio worklet that collects a live stream's samples
tools/check-record.mjs, .github/workflows/render-record.yml   records in headless Chrome and measures the file
```

Two small helpers from `recorder.js`, worth reading for their comments:

```js
/** Bits per second: enough for fine hair; 8 million at 1280 x 720. */
export const bitrate = ({ width, height }) => Math.round(Math.min(16e6, width * height * 8.7));
const MAX_WAITING = 6; // pictures waiting for the encoder; more than this and it cannot keep up, so pictures are left out
```

## The MP4 in one picture

```text
ftyp   "this is an MP4"
moov   the index: tracks, codecs, and for every frame its size and duration
  trak video   stts: [[count, duration], ...]   stsz: sizes   stco: where the data starts
  trak sound   the same for the sound
mdat   the encoded pictures and sound, one after another
```

`mp4.js` writes `moov` before `mdat` so a player can start at once. A box is just a 4-byte length, a 4-byte name and the contents: `box('mdat', ...data)`.

## Worked example: frame timing

```text
30 frames a second, video time scale 90000 per second
frameTimes(4)        -> [0, 3000, 6000, 9000]
durations(...)       -> [3000, 3000, 3000, 3000]
runs(...)            -> [[4, 3000]]          one entry for the whole steady video
live, one frame lost -> times [0, 3000, 9000, 12000] -> runs [[1, 3000], [1, 6000], [2, 3000]]
```

## Common mistakes

- Using wall-clock time for every frame in a frame-by-frame render: the slow computer's video plays too slowly.
- One sound at a time. When the conversation's two voices overlap, they must be **added**, and the sum clipped.
- Keeping the whole video forever: it is in memory. THREE-DIMENSION stops at 10 minutes.
- Promising a frame rate you only checked in a headless browser. The docs say what was measured where.

## Interview questions

**1. How would you let users record a WebGL scene with sound?**
Draw the canvas into `VideoFrame`s, encode them with `VideoEncoder`, mix the app's sounds into PCM and encode with `AudioEncoder`, and mux into MP4 (or use `MediaRecorder` if its start-up delay is acceptable).

**2. Why would a recording's lips and voice drift apart, and how do you prevent it?**
If the sound is placed by when it was started rather than by where the lips were; take the playback position from what the lips were drawn from, many times, and use the median.

**3. What is a keyframe, and why one every 2 seconds?**
A complete picture the decoder can start from; more often makes seeking easier but the file bigger.

**4. What would you test automatically here?**
That a headless browser can record, that the file's length matches its start and end, that a tone played at a known time is at that time in the file.
