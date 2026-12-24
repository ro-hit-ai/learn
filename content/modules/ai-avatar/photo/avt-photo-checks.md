# Photo upload with face checks

## 5-minute revision card

**Key rules**

- The upload route does things in this order: **consent**, **size limit**, decode and clean the image, **detect faces**, **run checks**, then store. A rejected photo is **never stored**.
- The face detector sits behind an **interface**: `detect(image) -> list[Face]`. The real one is OpenCV's YuNet; tests use `FakeFaceDetector`, which returns canned faces and never looks at pixels.
- Every check returns `pass`, `warn`, `fail` or `skip` with a message that says **what to do**. Only failed **hard** checks reject; warnings inform.
- No real photo is ever committed. Tests use generated images and the fake detector.

**3 gotchas**

- Trusting the first box the detector returns. Detectors find faces in curtains; THREE-DIMENSION adds plausibility checks (eye distance, skin colour) and treats a doubtful face as no face.
- Rejecting soft or small photos outright. People have the photo they have; warn and let them go on.
- Reading the whole upload into memory before checking its size.

**3 interview one-liners**

- *How do you test code that uses a face detector?* Put it behind an interface and inject a fake that returns known faces.
- *Hard and soft checks?* Hard checks protect the result (no face, far too small); soft ones explain a weaker result (soft skin).
- *Why not store a rejected upload?* Privacy and storage: you keep only what the person agreed to and what you can use.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

The **passport photo booth** at a post office. It checks that there is exactly one face, that it is big enough, lit and looking straight ahead. Some problems mean "take it again" (two people in the picture). Some only mean "it will do, but it could be better" (a bit dark). And the booth does not keep the photos it refused.

## How THREE-DIMENSION does it

M1 (commit `f853afa`, "photo upload with face checks, SQLite metadata, upload panel"), then `f41d6ed` (faces at many sizes, plausibility checks) and `0499240` ("Warn (never block) when the face is soft").

```text
backend/app/faces.py     Face dataclass, FaceDetector protocol, YuNetDetector, FakeFaceDetector, plausibility checks
backend/app/checks.py    run_checks(image, faces, settings) -> [CheckResult], hard_failures()
backend/app/imaging.py   load_and_clean: decode, fix rotation, strip metadata, re-encode as JPEG
backend/app/avatars.py   POST /api/avatars: consent, limited read, detect, check, store photo + SQLite row
backend/app/db.py        a tiny SQLite layer (standard library), one short-lived connection per call
backend/tests/conftest.py  app.dependency_overrides for settings, detector and speech engine
```

The route, trimmed:

```python
@router.post("", status_code=201)
async def create_avatar(file: UploadFile = File(...), consent: str = Form("false"),
                        s: Settings = Depends(get_settings), detector: FaceDetector = Depends(get_detector)):
    if consent.strip().lower() not in {"true", "1", "yes", "on"}:
        return _error(400, "consent_required", "You must confirm consent before uploading a photo.")
    data = await _read_limited(file, int(s.max_upload_mb * 1024 * 1024))   # stops reading past the limit
    if data is None:
        return _error(413, "file_too_large", f"The file is larger than {s.max_upload_mb:g} MB.")
    clean = load_and_clean(data, s)
    faces = detector.detect(clean.bgr)
    results = run_checks(clean.bgr, faces, s)
    if hard_failures(results):
        return _error(422, "checks_failed", "This photo was not accepted. ...", checks=[...])  # nothing stored
    ...  # write photo.jpg under storage/ (git-ignored) and one row in SQLite
```

The errors all have one shape, `{"error": {"code", "message"}}`, and a 422 still carries the faces and checks so the panel can show **why**.

## The checks

| Check | Hard? | Rule (settings in `config.py`) |
|---|---|---|
| Exactly one face | yes | one confident detection |
| Face large enough | fail under 120 px, warn under 240 px | width of the face box |
| Sharp enough | fail under 12, warn on low skin detail | variance of the Laplacian at a fixed width |
| Good lighting | yes | mean gray of the face between 50 and 215 |
| Facing the camera | fail far, warn a little | nose offset along the eye line, eye-line angle |
| Even exposure, mouth closed | warn only | eye whites, backlight, a dark gap between the lips |

Sharpness is measured at a **fixed width** (256 px), so a big photo does not look sharper just because it has more pixels. Later the detail check moved to the middle of the face only, because hair and glasses frames are sharp even when skin is soft.

## Dependency injection makes it testable

```python
@pytest.fixture
def client(settings, detector, engine):
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_detector] = lambda: detector   # FakeFaceDetector(faces=[good_face()])
    yield TestClient(app)
    app.dependency_overrides.clear()
```

Each test decides what the "detector" sees, and builds the image with Pillow (bright, dark, blurred). No real face, no model download in CI.

## Worked example: why a doubtful face fails "one face"

YuNet sometimes finds a "face" in a patterned shirt. `assess_face()` in `faces.py` fills `Face.problems` when the eye distance is implausible for the box or too little of the box is skin-coloured. `run_checks` then reports *"Found something that might be a face, but not confident it is one (...)"* and every other check is skipped. Saying **why** is the difference between a person retaking the photo and a person giving up.

## Common mistakes

- Messages like "invalid image". Say what is wrong and what to do.
- Hard-coding thresholds in the checks. Keep them in settings, so tests can change them and you can tune them.
- Writing the file first and checking afterwards, then forgetting to delete it on failure.
- Logging pixels, file names or face boxes. THREE-DIMENSION logs none of them.

## Interview questions

**1. How would you design an image upload endpoint?**
Require consent, limit the size while reading, decode and normalise (rotation, strip metadata), validate, store outside the web root under a random id, return one error shape.

**2. What is a Protocol in Python?**
A structural interface: any class with a matching `detect` method fits, without inheriting from anything. Good for real-versus-fake implementations.

**3. Why measure sharpness at a fixed size?**
The variance of the Laplacian grows with resolution and detail; resizing to a fixed width makes photos comparable.

**4. Which HTTP codes would you use here?**
400 for missing consent or an empty file, 413 for too large, 422 when the photo fails its checks, 503 when the detector is not available, 201 when created.
