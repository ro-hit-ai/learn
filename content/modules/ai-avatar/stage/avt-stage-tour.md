# The map of the app, and the 3D stage

## 5-minute revision card

**Key rules**

- THREE-DIMENSION (Avatar Studio) is two programs: a **three.js page** (Vite, plain JavaScript) and a **FastAPI backend** (Python). Everything runs on your own computer: no paid services, no keys, no GPU.
- The page talks only to its own address. Vite's dev server **proxies** `/api` to FastAPI on port 8000, so there is no CORS to set up.
- A three.js picture needs five things: **renderer, scene, camera, lights, objects**. A lit material (`MeshStandardMaterial`) is black without lights.
- Animation runs on **time**, not frame counts: `clock.getDelta()` gives seconds since the last picture.
- `/api/health` reports an API **schema number**. The page checks it once and shows one clear message when page and backend disagree.

**3 gotchas**

- Forgetting `camera.aspect` and `updateProjectionMatrix()` on resize: the avatar looks squashed.
- Letting OrbitControls go under the floor or pan away: users lose the avatar and think the app broke.
- A blank page when WebGL is off. THREE-DIMENSION catches the error and says what to do (`showNoGraphics` in `stage.js`).

**3 interview one-liners**

- *Why a proxy in development?* One origin for page and API: no CORS, and the same paths as in production.
- *Why `dt` and not frames?* Screens run at 60, 120 or 144 Hz; time-based motion looks the same everywhere.
- *Why a schema number?* A stale backend fails in strange places; one check at start turns that into one clear message.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **theatre**. The stage (scene) has a floor, lamps (lights) and a camera on a dolly that circles the actor (OrbitControls). The actor (the avatar) only knows how to move its joints. Backstage (FastAPI) does the slow work: checking photos, making voices, talking to a model. The stage manager (the page) asks backstage for things through one door (`/api`).

## What this module is

This module retells how THREE-DIMENSION was built, one feature per lesson, in the order it happened. Each lesson has three parts: **the idea** in plain words, **how THREE-DIMENSION does it** (real files and pull requests, so you can read the code), and **a small piece you rebuild by hand**. The exercises are small on purpose. Write them yourself; the hints and the solution are there when you are stuck.

| Milestone in THREE-DIMENSION | What it added | Lessons here |
|---|---|---|
| M0 (16 Dec 2026, commit `9886a2d`) | FastAPI health, three.js stage, stand-in avatar, gestures | this one, `avt-gestures` |
| M1 (`f853afa`) | Photo upload, face checks, SQLite | `avt-photo-checks` |
| M2 (`2bff8f3`, `eff1692`) | Measured avatar spec, photo on the face | `avt-measure-spec`, `avt-face-texture` |
| Realistic body (`a1429d0` and on) | Rocketbox body, retargeting, hair, dress up (PRs #17, #18) | `avt-rigged-bodies` |
| Face model (PRs #11, #14, #15) | MediaPipe points in a separate venv, a 3D face model fit | `avt-face-fit` |
| M3 (`827131a`, PR #19) | Local voices, lip sync on the audio clock | `avt-local-voices`, `avt-lip-sync` |
| Moods (PR #26) | Faces and postures that blend | `avt-moods` |
| AI chat (PRs #29, #37) | A local model answers out loud, sentence by sentence | `avt-ai-chat` |
| Mirror mode (PR #28) | The avatar copies your face from the webcam | `avt-mirror-mode` |
| Living stage, Tell it (PR #40, `tell-it` branch) | Commands in plain words, undo and redo | `avt-tell-it` |
| Talking photo, 3D head (PRs #3, #4, #5, #9) | Optional heavy models, kept off by default | `avt-heavy-models` |
| M4 recording (`b43e707`, PRs #32, #36) | MP4 in the browser with WebCodecs | `avt-recording` |
| Conversation (PR #27) | Two avatars take turns with a script | `avt-conversation` |
| Live rooms (PRs #30, #34, #39) | Room server and WebRTC between browsers | `avt-live-rooms`, `avt-rooms-lab` |
| Dating profiles (PRs #43, #46) | Private profiles on this computer | `avt-dating-profiles` |
| Render checks (`beb4486`) | Tests and headless screenshots in GitHub Actions | `avt-tests-ci` |

## How THREE-DIMENSION does it

The very first commit, `9886a2d` ("M0: project skeleton, FastAPI health, Three.js stage, stand-in avatar with gestures"), set up the shape that every later feature plugged into:

```text
backend/app/main.py       FastAPI app, routers, /api/health
frontend/vite.config.js   proxy /api -> 127.0.0.1:8000, /rooms -> 8001 (live rooms, later)
frontend/src/stage.js     renderer, lights, floor, camera, OrbitControls
frontend/src/avatar/      the avatar behind one interface (next lesson)
frontend/src/main.js      wiring: stage + avatar + panels
```

`stage.js` sets the camera so the whole body fits (`HOME = (0, 1.3, 3.25)`, looking at `(0, 0.95, 0)`), allows a full 360 degree turn, and stops the camera just above the floor (`maxPolarAngle = Math.PI * 0.495`). Later it gained a face view, a two-person view and a fixed output size for recording, but the core is the same 40 lines you write in the practice.

The **schema number** arrived on 17 Dec (`0daec04`, "Stale-backend safeguard"). `frontend/src/apiSchema.js` keeps `EXPECTED_API_SCHEMA` (13 at the time of writing, one step per API change, with a comment for each), and `checkSchema(health)` returns a message that says which side to restart.

## The five parts of a three.js picture

```js
const renderer = new THREE.WebGLRenderer({ antialias: true }); // draws into a <canvas>
const scene = new THREE.Scene();                                  // everything that is drawn
const camera = new THREE.PerspectiveCamera(40, w / h, 0.05, 60); // field of view in degrees, aspect, near, far
scene.add(new THREE.DirectionalLight(0xffffff, 2));             // lit materials need light
scene.add(mesh);                                                 // geometry + material
renderer.render(scene, camera);                                  // one picture
```

Units are metres, y is up, and the avatar faces +z, towards the camera. THREE-DIMENSION keeps those conventions everywhere, so a gesture written for the stand-in works on the realistic body later.

**Shadows** need three switches: `renderer.shadowMap.enabled`, `light.castShadow` and `mesh.castShadow` / `ground.receiveShadow`.

## Time, not frames

```js
const clock = new THREE.Clock();
function loop() {
  const dt = clock.getDelta();   // seconds since the last call
  avatar.update(dt);             // every moving thing gets the same dt
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
```

THREE-DIMENSION's avatar clamps `dt` to at most 0.1 s (`index.js`), so a tab that was in the background does not jump a whole gesture forward when it comes back.

## Worked example: the breath

The idle breath in THREE-DIMENSION is not a plain sine, because a sine reads as a machine. `breath()` in `gestures.js` fills in 40 % of the cycle, empties more slowly and rests before the next one:

```js
export function breath(time, period = 4.2) {
  const t = ((time / period) % 1 + 1) % 1;              // 0..1 through one breath
  if (t < 0.4) { const x = t / 0.4; return x * x * (3 - 2 * x); }
  if (t < 0.9) { const x = (t - 0.4) / 0.5; return 1 - x * x * (3 - 2 * x); }
  return 0;                                              // a short rest
}
```

For the practice a sine is fine. Try this one afterwards and watch the difference.

## Common mistakes

- Adding the canvas but never removing it in the React cleanup: in development React mounts twice and you get two canvases.
- Creating geometry or materials inside the loop. Create once, change properties every frame.
- Putting the API address (`http://127.0.0.1:8000`) in page code. Use the proxy and relative paths.
- No message when the backend is down. THREE-DIMENSION shows a status badge and keeps the stage working.

## Interview questions

**1. What does a WebGL renderer need to draw one picture?**
A scene with objects, a camera and (for lit materials) lights. `renderer.render(scene, camera)` draws one frame; a loop with `requestAnimationFrame` draws the next ones.

**2. How would you stop users losing the model with orbit controls?**
Fix the target on the model, turn off panning, limit the distance and the polar angle so the camera stays above the floor.

**3. Why put a version number in a health endpoint?**
So the client can detect a stale server at start-up and tell the user exactly what to restart, instead of failing later on a missing field.

**4. Why is the backend a separate Python program and not code in the page?**
Image analysis, speech and models are Python libraries (OpenCV, numpy, Ollama's API). The page stays a thin, fast drawing program; slow work happens behind a small HTTP API.

## Predict the output

```js
let a = 0, b = 0;
const speed = 1; // units per second
for (let i = 0; i < 60; i++) a += speed * (1 / 60);   // one second at 60 Hz
for (let i = 0; i < 144; i++) b += speed * (1 / 144); // one second at 144 Hz
console.log(a.toFixed(2), b.toFixed(2));
let c = 0;
for (let i = 0; i < 144; i++) c += 0.01;              // "per frame" at 144 Hz
console.log(c.toFixed(2));
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
1.00 1.00
1.44
```

With `dt` both screens move 1 unit in a second. Counting frames moves 0.6 at 60 Hz but 1.44 at 144 Hz.
