# Tests, fakes and render checks in CI

## 5-minute revision card

**Key rules**

- Backend: **pytest**, with **fakes** behind every interface (face detector, speech engine, chat model, landmark worker) swapped in with `dependency_overrides`. No real photo, voice or model in tests.
- Frontend: **node's built-in test runner** (`node --test`), on **pure logic** modules (lip sync, moods, mirror maths, script parser, room protocol). No extra packages.
- A number shared by two programs (the **API schema**) gets a test that **reads both** files.
- **GitHub Actions** runs the suites on every push. Render workflows open the page in **headless Chrome** and keep **pictures** of the avatar, made with **drawn test faces only**.
- Every claim in the docs says what was **checked**, where, and what was **not**.

**3 gotchas**

- Logic tangled with the DOM or three.js: nothing can be tested without a browser. Keep the maths in plain modules.
- Tests that depend on the date or the computer. Pass `today` in; use a fixed seed.
- Committing screenshots of a real person. Draw test faces.

**3 interview one-liners**

- *Fake or mock?* A fake is a small working implementation (returns canned faces); a mock records calls. Fakes keep tests readable.
- *Why test pure logic separately?* It is fast, exact and runs anywhere; the browser parts get a few end-to-end checks.
- *What is a visual regression check?* Rendering fixed scenes and comparing pictures, by eye or by pixels, on every change.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **test kitchen**. Every recipe (feature) is cooked with plastic ingredients (fakes) that behave the same every time, so you know when the recipe changed. Once a day a photographer takes the same photo of each dish from the same angle (the render check), so anyone can see whether it still looks right.

## How THREE-DIMENSION does it

- `backend/tests/conftest.py`: fixtures for settings (a temporary `storage/`), `FakeFaceDetector`, `FakeSpeechEngine`, generated images; `backend/tests/` has more than 20 test files (photo checks, spec, texture, likeness, speech, chat, rooms, dating, talking photo).
- `frontend/test/`: `node --test test/*.test.js`, about 50 files, several loading the shipped GLB bodies to check joints, morphs, moods and dress up without a graphics chip.
- `.github/workflows/`: `render.yml` (`beb4486`, 21 Dec: "headless Chrome draws the realistic body with the drawn test faces and keeps the pictures as a run artifact"; `729240d` put them on the `render-shots` branch, where the GitHub API can read them), plus `render-conversation.yml`, `render-mirror.yml`, `render-moods.yml`, `render-record.yml`, `render-rooms.yml`, `render-head.yml` and `chat-tests.yml`.
- Changes to the look were judged on **before and after** pictures from those runs (for example the hair-volume branch, PR #12).

The top of `render.yml` says why it is safe:

```yaml
# Renders the realistic body in headless Chrome (software WebGL) and keeps the screenshots as a run artifact, so the look can be
# checked without a computer with a screen. Drawn test faces only: this repository is public, and so are its run artifacts.
```

And it installs the browser driver **outside** the project's dependencies:

```yaml
- name: Install Playwright (outside the project's dependencies)
  run: |
    npm install --no-save --no-package-lock playwright@1.49.1
    npx playwright install --with-deps chromium
```

## Stage 1: the backend

```python
"""The smallest backend with a health check that says which API version it speaks."""
from fastapi import FastAPI

API_SCHEMA = 1  # one step up for every change the page must know about; keep EXPECTED_API_SCHEMA in frontend/apiSchema.js equal

app = FastAPI(title="ci-lab")


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "schema": API_SCHEMA}
```

```python
from fastapi.testclient import TestClient

from app import API_SCHEMA, app


def test_health_reports_the_schema():
    r = TestClient(app).get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "schema": API_SCHEMA}


def test_page_and_backend_agree():
    # the page's number lives in a JavaScript file; read it as text so the two can never drift apart unnoticed
    import re
    from pathlib import Path
    js = (Path(__file__).parent.parent / "frontend" / "apiSchema.js").read_text()
    assert int(re.search(r"EXPECTED_API_SCHEMA = (\d+)", js).group(1)) == API_SCHEMA
```

## Stage 2: the page

```js
// The page and the backend must agree on the API. Keep this equal to API_SCHEMA in backend/app.py.
export const EXPECTED_API_SCHEMA = 1;

/** { ok: true } when the health answer matches this page, otherwise { ok: false, message } that says what to restart. */
export function checkSchema(health, expected = EXPECTED_API_SCHEMA) {
  const got = health?.schema;
  if (got === expected) return { ok: true };
  if (Number.isInteger(got) && got > expected) return { ok: false, message: 'The page is out of date: reload it.' };
  return { ok: false, message: 'The backend is out of date: stop it and start it again.' };
}
```

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSchema, EXPECTED_API_SCHEMA } from '../apiSchema.js';

test('the same number is fine', () => {
  assert.deepEqual(checkSchema({ schema: EXPECTED_API_SCHEMA }), { ok: true });
});

test('an older or missing number asks to restart the backend', () => {
  assert.match(checkSchema({ schema: EXPECTED_API_SCHEMA - 1 }).message, /backend/);
  assert.match(checkSchema({ status: 'ok' }).message, /backend/);
  assert.match(checkSchema(null).message, /backend/);
});

test('a newer number asks to reload the page', () => {
  assert.match(checkSchema({ schema: EXPECTED_API_SCHEMA + 1 }).message, /page/);
});
```

```json
{
  "name": "ci-lab-frontend",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test test/*.test.js"
  }
}
```

## Stage 3: the workflow

```yaml
# Runs both test suites on every push and pull request. Nothing secret is needed.
name: Tests

on:
  push:
  pull_request:

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: python -m pip install fastapi httpx pytest
      - run: python -m pytest -q

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm test
```

The workflow was not run on GitHub while this lesson was written; both suites were run locally (2 and 3 tests passing).

## Worked example: a bug that a test now guards

On 24 Dec two branches were merged and a part of the Speak panel was lost, so the page did not load. The fix, `eb2fc38`, says: *"the part lost when two changes were joined is back, so the page loads; the test knows the wider talking view."* The fix came with a test. That is the rule: every bug that reached the owner becomes a test.

## Common mistakes

- Tests that need the internet (a model download, a CDN). They fail on a train and in CI.
- One giant end-to-end test. When it fails you do not know why. Many small pure tests, few end-to-end ones.
- Green CI that runs nothing (a wrong path, `test/` without a glob). Check the count of tests in the log.
- Workflows with `contents: write` everywhere. THREE-DIMENSION grants it only to the job that replaces the pictures branch.

## Interview questions

**1. How would you test an app built on a face detector, a voice and an LLM?**
Put each behind an interface with a fake; test the app's own logic and API with the fakes; run the real models by hand or in a separate, optional job.

**2. How do you check a 3D scene in CI?**
Serve a test page, render fixed scenes in headless Chrome with software WebGL, keep screenshots as artifacts, and compare them by eye in the pull request (or by pixel difference with a tolerance).

**3. What should never be in a public CI artifact?**
Secrets, personal data, photos of real people, private model files.

**4. How do you keep two codebases in step on a shared constant?**
One source of truth where possible; otherwise a test that reads both and fails when they differ.
