# CI for a Python AI app

## 5-minute revision card

**Key rules**

- CI runs the same checks for everybody on a clean machine: **lint, types, tests, evals with the fake model**, then the image.
- Fast and cheap checks go first. A typo should fail in seconds, not after ten minutes.
- `uv sync --locked` installs exactly what's in the lock file, or fails.
- Give the workflow the smallest rights (`contents: read`) and **no key**. Real-model evals are a separate workflow that a person starts.
- Pin actions to a commit id. A tag like `v7` can be moved to other code.

**3 gotchas**

- `pull_request_target` together with the code of a stranger: their code runs with your secrets.
- "It works on my machine" because of a package you installed by hand months ago.
- Turning on every lint rule in an old project. A thousand warnings, and nobody reads them.

**3 interview one-liners**

- *Linter or type checker?* A linter finds suspicious patterns in the text. A type checker follows values between functions and finds calls that don't fit.
- *What runs on each pull request in an AI project?* Lint, types, tests and the golden set with a fake model: free, quick and always the same.
- *How do you protect the API key in CI?* It isn't in the normal workflow at all. A separate one has it, in an environment that needs an approval.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

The **check before a flight**. The same list every time, read aloud, also by a pilot with twenty years of experience. It isn't about trust. It's about the one day when somebody is tired. And nobody takes off with one item open.

"CI/CD" in the Node.js module explains the idea. Here's the version for this project.

## Two tools for Python

**ruff** is a linter and a formatter, and very fast. **mypy** checks type hints. Their settings go at the end of `pyproject.toml`:

```toml
[tool.ruff]
line-length = 130
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "S"]
ignore = ["S101"]           # assert is fine in tests and small checks

[tool.ruff.lint.per-file-ignores]
"test_*.py" = ["S"]

[tool.mypy]
python_version = "3.12"
check_untyped_defs = true
warn_unused_ignores = true

[[tool.mypy.overrides]]
module = ["llm"]            # older code: new files are checked now, this one gets its turn later
ignore_errors = true

[[tool.mypy.overrides]]
module = ["anthropic.*", "openai.*", "psycopg.*", "yaml.*"]
ignore_missing_imports = true
```

What the rule groups do: `E` and `F` are the basics (unused imports, unknown names), `I` sorts imports, `B` finds likely bugs, `UP` suggests newer syntax, and `S` looks for security problems.

### What they found in this very project

When these tools ran over `prod-lab` for the first time, they found real things:

| Finding | What it meant | What was done |
|---|---|---|
| `B905` in the judge's statistics | `zip` silently stops at the shorter list | `strict=True`, so different lengths are an error |
| `S608` in `costs.py` | SQL built from a string | the column is checked against a list, so the rule is switched off **on that line**, with the reason |
| mypy: "None is not indexable" in a test | a cache lookup can return `None` | the test now checks for it first |
| mypy: eight errors, half of them in `llm.py` | older code without careful types | new files are checked now, and `llm.py` gets its turn later |

Two lessons from this. `# noqa: S608 (checked above)` is fine, and a `# noqa` without a reason isn't. And you don't have to fix an old project in one day: check new code strictly, and take the old files off the list one by one.

On your copy, ruff reports two old-style imports in `llm.py` and `agent.py`. `ruff check --fix .` repairs them.

## The workflow

```yaml
# .github/workflows/ci.yml: the same checks for everybody, on a clean machine
name: ci
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read                  # this token can read the code and nothing else

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true        # a new push makes the old run useless

env:
  LLM_PROVIDER: fake              # no key in here, so no run can spend money

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: astral-sh/setup-uv@1db35dd8eee11c5894872e0b383ae6c406cf738d # v10.4.0
        with:
          version: "0.14.0"
          enable-cache: true
      - run: uv sync --locked
      - run: uv run ruff check .
      - run: uv run mypy .
      - run: uv run pytest -q
      - run: uv run python evals.py

  image:
    needs: check
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - run: docker build -t prod-lab .
      - name: The container starts and answers
        run: |
          docker run -d --name app -p 8000:8000 prod-lab
          curl --fail --retry 10 --retry-delay 1 --retry-all-errors http://127.0.0.1:8000/readyz
```

- **`push` on main and `pull_request`**: each change is checked before and after it's merged.
- **`permissions: contents: read`**: if a package or an action turns out to be evil, the token can't change your repository.
- **`uses: ...@3d3c42e...`** is the commit id of a release, with the version as a comment. Tools such as Dependabot can update both.
- **`persist-credentials: false`** doesn't leave the token on the disk for later steps.
- **`LLM_PROVIDER: fake`** and no secret anywhere. So a stranger's pull request can run safely, and no run costs money.
- **`python evals.py`** ends with 1 if the golden set got worse. That's the gate from "Evals in CI".
- **The `image` job** builds the Dockerfile and waits until `/readyz` answers. That's where you find out that a file is missing in the image. Without `APP_TOKENS` the app accepts everyone, and that's allowed only with the fake model.

Set the branch rule in GitHub (Settings, Rules) so that `main` takes only changes with a green `check`. Without it, red is just a colour.

## Live evals, started by a person

```yaml
# .github/workflows/evals-live.yml: the golden set on the real model. It costs money, so a person starts it.
name: live evals
on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  evals:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    environment: live-evals       # in the repository settings, let this environment wait for your approval
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: astral-sh/setup-uv@1db35dd8eee11c5894872e0b383ae6c406cf738d # v10.4.0
        with:
          version: "0.14.0"
      - run: uv sync --locked
      - run: uv run python evals.py --live
        env:
          LLM_PROVIDER: anthropic
          LLM_MAX_REQUESTS: "20"
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

`workflow_dispatch` gives you a "Run workflow" button. The key belongs to the environment `live-evals`. In the repository settings you can require an approval for it, and allow only the `main` branch. `LLM_MAX_REQUESTS` is the last brake: 12 cases need 12 requests.

Use a key made only for this, with a small spending limit at the provider. If it leaks, the damage is small and you can switch it off without stopping your app.

## Rules for the rules

```python
# test_ci.py: rules for the workflow files, so nobody weakens them by accident
import re
from pathlib import Path

import pytest
import yaml

FILES = sorted(Path(".github/workflows").glob("*.yml"))


@pytest.mark.parametrize("file", FILES, ids=lambda f: f.name)
def test_every_workflow_is_locked_down(file):
    text = file.read_text(encoding="utf-8")
    flow = yaml.safe_load(text)
    assert flow["permissions"] == {"contents": "read"}
    assert all(re.fullmatch(r"[\w./-]+@[0-9a-f]{40}", u) for u in re.findall(r"uses: (\S+)", text))      # a tag can move
    assert all(job["timeout-minutes"] <= 15 for job in flow["jobs"].values())


def test_code_from_a_pull_request_never_meets_a_secret():
    for file in FILES:
        text = file.read_text(encoding="utf-8")
        assert "pull_request_target" not in text
        if "pull_request" in text:
            assert "secrets." not in text and "LLM_PROVIDER: fake" in text


def test_ci_runs_every_check():
    steps = yaml.safe_load(Path(".github/workflows/ci.yml").read_text(encoding="utf-8"))["jobs"]["check"]["steps"]
    commands = " ".join(s.get("run", "") for s in steps)
    assert all(tool in commands for tool in ("--locked", "ruff check", "mypy", "pytest", "evals.py"))
```

A workflow file is code that decides what else gets checked. One quick edit ("let me add the secret here for a moment") can undo all of it, so a test watches it.

## Before you push

Run the same commands at home. They take a few seconds:

```text
uv run ruff check .
uv run mypy .
uv run pytest -q
uv run python evals.py
```

`uv run` uses the project's own environment and installs what's missing.

**What was checked:** ruff 0.17.8, mypy 2.5.0, the tests and the evals were run for this course on this code, and the commit ids were compared with the tags on GitHub in December 2026. **Not run:** the workflows on GitHub, `uv sync` and `uv run`. Your first push is the real test.

## When a check is red

1. Read the **first** error, not the last.
2. Run that one command at home.
3. Passes at home and fails in CI? Look for a file that isn't committed, another Python version, upper and lower case in file names (Windows doesn't care, Linux does), or tests that depend on the order or the clock.
4. Fix the cause. Don't switch the check off "for now".

## Common mistakes

- CI installs with `pip install -r requirements.txt` without exact versions, and one morning everything is red.
- Secrets as `env` for the whole workflow. Give a secret only to the step that needs it.
- Tests that call the real model on each push: slow, expensive, and red at random.
- A check that has been red for weeks. People stop looking. Fix it or delete it.

## Interview questions

**1. What's in your CI pipeline for an AI app?**
Install from the lock file, ruff, mypy, pytest with a fake model, and the golden set compared with a baseline. Then build the image and check that the container answers. Real-model evals run by hand or at night, with a separate key and a request cap.

**2. Why not run the real evals on each pull request?**
They cost money, take long and vary. And a pull request from outside must not get a key. So the fast, free checks run always, and the real ones before a release.

**3. What's dangerous about `pull_request_target`?**
It runs with the rights and secrets of the main repository. If the workflow then checks out and runs the code from the pull request, a stranger's code can read them.

**4. How do you introduce types into an old code base?**
Check new files from day one, put the old ones on a list of exceptions, and shorten the list a little with each change. The tool runs in CI, so it never gets worse.

**5. Why pin actions to a commit?**
A tag can be moved, for example after somebody stole the maintainer's account, and then your pipeline runs their code. A commit id always means the same code.

## Predict the output

```python
human = [True, False, True, True]
judge = [True, False]
print(sum(h == j for h, j in zip(human, judge)) / len(judge))
try:
    list(zip(human, judge, strict=True))
except ValueError:
    print("different lengths")

steps = [("ruff", 2), ("mypy", 8), ("pytest", 15), ("image", 120)]
print(sum(s for _, s in steps[:2]), sum(s for _, s in reversed(steps)))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
1.0
different lengths
10 145
```

Two verdicts are missing, and the result still says 100%. That's the bug behind rule `B905`. The last line: if mypy finds the error, you know after 10 seconds. With the slow image build first, you'd wait more than two minutes for the same news.
