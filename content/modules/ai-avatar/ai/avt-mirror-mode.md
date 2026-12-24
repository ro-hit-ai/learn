# Mirror mode: a face tracker in the browser

## 5-minute revision card

**Key rules**

- **MediaPipe Face Landmarker** (Apache-2.0) runs **in the browser** (WebAssembly, GPU or CPU). It gives 52 **blendshape scores** (ARKit names: `eyeBlinkLeft`, `jawOpen`, `mouthSmileRight`, ...) and a **4x4 face transform**.
- Every file it needs is **served by the app** (the npm package and a 4 MB model in `public/`), so nothing is fetched from the internet and **no picture leaves the computer**. Nothing is saved.
- The version is **pinned** (0.10.35): from 1.0.0 the package reports usage to a server every minute.
- Raw scores jitter: smooth them with a **One Euro filter** (smooth at rest, quick when moving). Scores are not the same as how shut an eye is: **ramp** them from the person's own resting value.
- In a **mirror**, the person's left is the avatar's right. Swap sides on purpose, and test it.

**3 gotchas**

- A filter with a fixed smoothing: either jittery at rest or laggy when moving. One Euro adapts to speed.
- Taking angles as they come: a webcam above the screen makes everyone look down. Learn "straight ahead" in the first moments.
- Turning the model's head as far as the person's: the neck mesh stretches. Limit the angles.

**3 interview one-liners**

- *What are blendshapes?* Named weights (0..1) for facial movements; a face tracker estimates them, a 3D face plays them back.
- *What is a One Euro filter?* A low-pass filter whose cutoff rises with speed: little jitter, little lag.
- *How do you keep webcam data private?* Run the model locally in the page, serve its files yourself, never upload or store frames.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **mime artist copying you** through a window. They watch your face (the tracker), but they do not copy every twitch (the filter), they know their arms are shorter than yours (the limits), and they copy you as a mirror does: you raise your right hand, they raise their left.

## How THREE-DIMENSION does it

PR #28 (23 Dec, `bd23794` "Mirror mode: the avatar copies the face in front of the webcam"), then `3cb5c09` (blink and smile ramps from the first check), `dbdaf0a` (tracker file paths of the pinned version, README and third-party notes), `ab78177` (docs: how it reaches the rigs).

```text
frontend/src/mirror/tracker.js   loadTracker(): FaceLandmarker in VIDEO mode, one face, blendshapes + transform; GPU, else CPU
frontend/src/mirror/panel.js     the camera (getUserMedia), the button, start and stop
frontend/src/avatar/mirror.js    pure logic: headAngles, scoresOf, oneEuro, the face from the scores, centring, limits
frontend/src/avatar/index.js     setMirror(state): the head turn takes the place of the head's own movement; lids, eyes and mouth follow
tools/render-mirror.mjs, .github/workflows/render-mirror.yml   a drawn face closes one eye; the check fails if the wrong lid moves
```

From `tracker.js`:

```js
// Version 0.10.35 is pinned on purpose: from 1.0.0 on, the package reports usage figures to a Google server every minute.
import { FaceLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';   // served by this app
...
detect(source, timeMs) {
  const t = Math.max(timeMs, lastTime + 1); // the tracker refuses a time that does not move on
  ...
}
```

And the comment that settles the sides, from `mirror.js`: *MediaPipe names its blendshapes after ARKit's. Its "Left" is the person's own left eye (the one on the right of the camera picture), as the bodies' morph eyeBlinkLeft is the avatar's own left.* So without mirroring the names already match; `mirrored` (the default) swaps them, so the same side of the **screen** moves.

## From scores to a face

| Score | Avatar | Why not use it directly |
|---|---|---|
| `eyeBlinkLeft/Right` | the lid | a shut eye reads only 0.35 to 0.4, an open one 0.05 to 0.15: ramp from the person's own open value to 0.4 |
| `jawOpen`, `mouthFunnel`, `mouthPucker` | mouth open and round | subtract the resting value learnt while centring |
| `mouthSmileLeft/Right` | smile morphs | the same |
| transform | head yaw, pitch, roll | centred on "straight ahead", limited, 35 % to the neck |

## Worked example: the One Euro filter at 30 frames a second

```text
values: 0, 0, 1, 1, 1      (the person suddenly opens the mouth)
minCutoff 1.5 Hz, beta 0.5
out:    0.00, 0.00, 0.46, 0.74, 0.87   ... and on to 1
```

At rest the cutoff is low (1.5 Hz): noise is flattened. When the value jumps, its speed `dx` is large, the cutoff rises with `beta * |dx|`, and the output catches up quickly.

## Common mistakes

- Loading the tracker from a CDN. It works, but every visit tells a third party, and offline it breaks.
- Sending the same timestamp twice to `detectForVideo`: it throws. Make times strictly increase.
- Keeping the mirror on when the face is lost: the head freezes in a pose. Ease back to the avatar's own life.
- No message when there is no camera or it is refused. Say what to do.

## Interview questions

**1. How would you animate a 3D avatar from a webcam?**
Run a face tracker in the page, read blendshapes and head pose each frame, smooth them, map them to the avatar's morphs and joints with per-person calibration and limits.

**2. Why calibrate at the start?**
Faces and cameras differ: a resting mouth is not 0, and "straight" depends on where the camera is. Subtracting the first moments removes both.

**3. Why pin a dependency's exact version?**
Behaviour, file paths and (here) privacy can change between versions; a pinned version only changes when you decide.

**4. GPU or CPU for the tracker?**
Try the GPU delegate and fall back to the CPU; one face at 30 frames a second is fine on a CPU.
