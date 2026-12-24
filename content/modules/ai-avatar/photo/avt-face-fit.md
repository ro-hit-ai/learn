# Landmarks in their own environment, and fitting a 3D face model

## 5-minute revision card

**Key rules**

- A dense **landmark model** (MediaPipe Face Landmarker) gives 468 points of the face in 3D. THREE-DIMENSION runs it in **its own virtual environment**, called as a **subprocess**, so its heavy dependencies never meet the project's.
- It is **optional**. When it is not set up, fails, or its reading is unstable, the app keeps its older estimate and the panel says why.
- Trust nothing from a subprocess until it is checked: readable JSON, the right number of points, finite numbers, **stable** across two sizes of the same photo.
- A **statistical face model** (ICT-FaceKit, MIT) is fitted to the points with **regularised least squares**: a face the model finds unlikely costs more, so noise cannot make a strange head.
- The **expression** in the photo is read (so a smile is not mistaken for wide cheeks) but **not put on the avatar**.

**3 gotchas**

- Installing a package with conflicting dependencies into the main environment (here: two OpenCV builds). Isolate it.
- Plain least squares on noisy points: it follows the noise. Add a prior.
- Assuming the landmark model's depth is measured. It is guessed from shading, so it counts less in the fit.

**3 interview one-liners**

- *Why a subprocess?* Isolation: separate dependencies, a crash cannot take the server down, and it can be turned off.
- *What is ridge regression?* Least squares plus a penalty on large weights; it trades a little bias for much less variance.
- *Why check stability at two sizes?* A real face gives the same points; a bad detection jumps around.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **specialist in another building**. You send them a photo and they send back a report. You do not move their whole lab into your office (their tools would clash with yours); you call them. You read their report before you use it: is it complete, does it make sense, would they say the same tomorrow? And if they are closed, you still finish the job the old way.

## How THREE-DIMENSION does it

- `ea634d2` (17 Dec): "Optional face outline from a dense landmark model (MediaPipe in its own venv), behind an interface, with a fallback".
- `backend/scripts/setup_oval.ps1` creates the separate environment and downloads `face_landmarker.task` (3.76 MB, git-ignored); `.env` gets `OVAL_PYTHON=...` pointing at that environment's Python.
- `backend/app/ovals.py`: `OvalProvider.measure(image) -> OvalResult(oval, reason, mesh, mesh_reason, ...)`, a real provider that runs `backend/tools/oval_worker.py` as a subprocess (about 1.7 s per photo), and `FakeOvalProvider` for tests. It checks the readings: `MAX_SPREAD`, `MAX_OFF_CENTRE`, `MESH_POINTS = 468`, `MAX_MESH_SPREAD = 0.04`, `MAX_MESH_TURN`.
- `0a51f5e` and PR #11 (21 and 22 Dec): "Shape the head with a 3D face model fitted to the photo's 3D points". The fit runs **in the browser** (`frontend/src/avatar/faceModel.js`), in a few milliseconds.
- PR #14 held the edge of the face to the measured outline; PR #15 took the landmark model's own error off (`SHIPPED_READING`, below).

The licence note in the README is worth copying as a habit: *the face outline model's licence is unconfirmed; check it before making this repository public*. The model file is not in the repository.

## The fit

`fitFace` finds the face's pose (turn, scale, shift) and 50 identity weights and 30 expression weights so that the model's 468 points land on the photo's. Per point the error is weighted: depth counts 0.35 (it is guessed), outline points and the inner lips count half. The prior:

```js
export const FIT = {
  iterations: 10,
  depth: 0.35,          // how much the photo's depth counts against width and height
  identityPrior: 0.3,   // larger: closer to an average face
  expressionPrior: 0.15,
  maxRms: 0.06,         // eye distances: a worse fit is not used
  maxTurn: 0.3,         // radians the head may be turned
  maxWeight: 3.5,       // weights are clamped to 3.5 standard deviations
};
```

Your `ridge(a, b, lam)` is that prior for one weight: `w = sum(a*b) / (sum(a^2) + lam)`. With `lam = 0` it follows the data exactly; a larger `lam` pulls `w` towards 0, which here means "towards an average face".

## A clever correction

The landmark model leans towards an average face. When the team ran the fit on pictures of the **shipped head itself**, it came back with the hairline 16 mm lower and the chin 12 mm higher, nearly the same in every picture. So every person got a low forehead. The fix (`SHIPPED_READING`): measure the shipped head's own pictures once, and compare each photo's weights with **that reading** instead of the head's true weights. The model's error cancels out. *Read it again when the landmark model, the head or `FIT` changes.*

## Worked example: least squares in 2D

```text
model points (0,0) (2,0) (0,2)      centroid (0.667, 0.667)
photo points (10,10) (14,10) (10,14)  centroid (11.333, 11.333)
s = sum((m - mc) . (p - pc)) / sum(|m - mc|^2) = 10.667 / 5.333 = 2
t = pc - s * mc = (10, 10)
```

The full fit does the same with rotation, 3D and 80 weights, solved as a linear system 10 times while the pose is refined.

## Common mistakes

- Parsing a subprocess's output with `eval` or trusting any field. Parse JSON and check every field.
- One reason for every failure ("it didn't work"). Say which check failed; it tells the person what to try.
- A fit with no guard. THREE-DIMENSION refuses a fit whose rms is over 0.06 eye distances or whose head is turned more than about 17 degrees.
- Putting the photo's smile on the avatar's neutral face.

## Interview questions

**1. How would you add an ML model with heavy dependencies to an existing Python service?**
Run it in its own environment as a subprocess (or a separate service) behind an interface, with a fake for tests, a timeout, checked output and a fallback when it is not there.

**2. What does regularisation do in a fit?**
It adds a cost for unlikely parameter values, so noise and outliers cannot push the model into an implausible shape.

**3. Why fit in the browser instead of the backend?**
The fit is small linear algebra (milliseconds), the model data is shipped with the page, and the result is applied to the 3D head there anyway.

**4. How do you know a measurement is stable?**
Measure the same input twice in slightly different ways (here: two image sizes) and compare; a large difference means the reading cannot be trusted.
