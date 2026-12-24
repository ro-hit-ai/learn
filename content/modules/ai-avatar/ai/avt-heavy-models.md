# Heavy models, kept optional: a talking photo and a 3D head

## 5-minute revision card

**Key rules**

- A model is worth adding when it fits **four limits**: the hardware you have, the **time per second of output**, the **licence**, and **privacy**.
- Heavy models are **optional**: off by default, in **their own environment**, installed by a **setup script**, and when off the panel says **why** and how to switch them on.
- **Measure** on the real machine and write the numbers down, with what was not measured.
- Read the licence for three questions: may I use it personally, may I sell something with it, may I share its files?
- The main app never depends on an optional model. The 3D avatar always works.

**3 gotchas**

- "It runs on a CPU" without the number. 67 seconds per second of speech is a different product from 0.1.
- A popular model with a non-commercial licence buried in a dependency (a face detector, a weights file).
- Installing PyTorch into the main environment "just to try": 3 to 7 GB and conflicts with what was there.

**3 interview one-liners**

- *How do you evaluate an open model for a product?* Licence of code and weights, hardware and speed on your target machine, quality on your inputs, and what data it needs.
- *Why keep it optional?* Size, speed and licences differ per user; the core must work everywhere.
- *What is "time per second of output"?* The real-time factor: below 1 is faster than real time.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **removable trailer**. The car (the app) drives everywhere on its own. When you need to move furniture, you hitch the trailer (the heavy model). It is slower, you need a tow bar (setup), and some trailers are only allowed on private roads (the licence).

## How THREE-DIMENSION does it

The project's own decision, in `CLAUDE.md`: **"no GPU and no rented hardware. Everything must run on this laptop (Intel integrated graphics, CPU only), with no paid or hosted services."** The early photo-to-3D GPU work was studied (`docs/M4_FEASIBILITY.md`, `docs/M4_GPU_TRIAL.md`, 16 Dec) and **parked**.

Two heavy features were still built, both optional:

| | Talking photo | 3D head from a video |
|---|---|---|
| PRs | #3, #5, #9 (`talking-photo`, `talking-speed`) | #4 (`head-3d-from-video`) |
| Model | SadTalker (Apache-2.0), after comparing Wav2Lip (non-commercial), LivePortrait (its face detector is non-commercial), Hallo2/3 (large NVIDIA GPU) | VHAP + GaussianAvatars on FLAME |
| Runs | on the CPU, slowly; an NVIDIA card is found by itself | on an NVIDIA GPU, for example free in Google Colab; the result is a file |
| Measured | 7 s of speech: about 67 s per second of speech, 36 with Quick (4 cloud CPU cores, OpenVINO) | the viewer was checked on a head drawn in code; **the GPU build has not been run yet** |
| Licence | fine for any use | personal, non-commercial only; files must not be shared |
| Setup | `backend/scripts/setup_talking.py` (about 450 MB, its own environment) | `gpu/build_head.sh`, `gpu/colab_build_head.ipynb` |

Notice the honesty in the docs: sizes marked "(estimate)", "tested with a computer-generated face, not yet on Windows or with a real photo", "the GPU build has not been run by anyone yet". That is what makes the docs trustworthy.

## Optional, done right

```text
.env                  TALKING_PYTHON=...   (not set: the feature is off)
backend/app/talking.py   checks the setup, runs the worker as a subprocess, reports progress, never blocks the rest
backend/tools/talking_worker.py   lives in the model's own environment
panel                 "Talking photo: not set up (run backend/scripts/setup_talking.ps1)"
tests                 a fake worker; the real model only by hand
```

The same pattern as the face outline (lesson `avt-face-fit`) and the Piper voices: **interface, subprocess in its own environment, fake for tests, a reason when off**.

## Worked example: is it fast enough for a chat?

```text
answer: 10 seconds of speech
CPU, Normal: 10 x 67 = 670 s = about 11 minutes
CPU, Quick:  10 x 36 = 360 s = 6 minutes
3D avatar with lip sync: the voice in about a second, the lips at once
```

So the talking photo is a **"make a video"** feature, not a **conversation** feature. The numbers decided the design.

## Common mistakes

- Choosing by demo videos. Measure on your machine with your inputs.
- Reading only the code's licence. The weights and every model it downloads have their own.
- A feature that fails with a stack trace when not installed.
- Promising the speed of a GPU to people with laptops.

## Interview questions

**1. How would you add a slow model to a responsive app?**
Run it in the background (a worker, a queue), report progress, let the person keep using the app, and offer a faster default.

**2. A model's code is MIT but its weights are non-commercial. Can you ship it in a paid product?**
Not with those weights. You need weights with a licence that allows it, or your own.

**3. What does "real-time factor" mean?**
Processing time divided by the duration of the output. 67 means a 1-second clip takes 67 seconds; under 1 is faster than real time.

**4. How do you keep a GPU-only feature usable for laptop users?**
Split it: build the heavy part once on a GPU machine (Colab), export a light file, and do only the cheap part (here, drawing splats) in the browser.
