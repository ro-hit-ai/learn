# Docker for a Python AI app

## 5-minute revision card

**Key rules**

- An image is your app with its exact Python and packages. If it runs in CI, it runs on the server.
- Copy `pyproject.toml` and `uv.lock` **first**, install, then copy the code. A code change then doesn't install everything again.
- **Two stages**: one with `uv` to install, one small one that only runs.
- Run as a normal user, not as root. No key in the image, ever. Settings come from the environment.
- `uv sync --locked` fails when the lock file doesn't fit, so no surprise versions get in.

**3 gotchas**

- `COPY . .` without a good `.dockerignore` puts `.env` and `.git` into the image, for everybody who can pull it.
- Listening on `127.0.0.1` inside a container. Nobody outside can reach it. Use `0.0.0.0`.
- `depends_on` alone waits until the database container has **started**, not until it can answer.

**3 interview one-liners**

- *Why multi-stage builds?* The final image has no build tools, so it's smaller and has fewer parts that can have security holes.
- *Why is the order of COPY important?* Docker reuses layers until the first one that changed. Put what changes rarely first.
- *How does the container get its API key?* As an environment variable or a mounted secret at run time, from the platform's secret store.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **packed lunch**. At home you have a whole kitchen (the builder). In the box goes only what you'll eat (the final image). The recipe says exactly what's in it (the lock file), so every box is the same. And you don't put your house key in the box.

If Docker is new to you, or a while ago, skim "Docker" in the Node.js module first. The ideas are the same. This lesson is about what's different with Python and `uv`.

## You don't need to install Docker

**Installing Docker Desktop is optional.** It takes several GB of disk space with its images. On Windows it normally runs on WSL 2, and Docker asks for 8 GB of memory and virtualization switched on in the BIOS. If your
disk is nearly full, skip it. You can finish this lesson, its assignment and the module test without it.

**The path without Docker:**

1. Write the `Dockerfile`, `.dockerignore` and `compose.yaml`, and read them line by line with the explanations below.
2. Run `test_image.py`. It checks these files as text, with Python only.
3. Let another computer build the image. In the next lesson, GitHub Actions builds it and checks that the container answers. In the deploy lesson, Render builds it from the same `Dockerfile`. You need a GitHub account for the first, and one at Render too for the second.

| Exercise | Docker on your computer? |
|---|---|
| the web service and its tests | no |
| writing and reading the Docker files, `uv lock`, `test_image.py` | no |
| the assignment (repair a bad Dockerfile) | no |
| `docker build` and `docker run` | **yes, optional**. GitHub Actions does the same job |
| `docker compose up` and `docker compose down` | **yes, optional**. Nothing in this module runs it for you, so without Docker you only read the Compose file |

## First, a service to put in the box

Until now `prod-lab` was a set of files. This small web app puts every layer together. First its settings:

```python
# settings.py: everything that differs between your laptop and the server comes from the environment.
import os
from collections.abc import Mapping
from dataclasses import dataclass, field

KEYS = {"anthropic": "ANTHROPIC_API_KEY", "openai": "OPENAI_API_KEY"}
MODELS = {"fake": "fake-model", "anthropic": "claude-haiku-5-5", "openai": "gpt-6-luna"}


@dataclass(frozen=True)
class Settings:
    provider: str = "fake"
    model: str = "fake-model"
    tokens: dict[str, str] = field(default_factory=dict, repr=False)            # token -> user. Never printed.
    database_url: str = field(default="", repr=False)
    daily_per_user: float = 0.01
    daily_total: float = 0.50


def load_settings(env: Mapping[str, str] = os.environ) -> Settings:
    """Reads and checks everything once, at the start. A wrong setting stops the app before it gets traffic."""
    provider = env.get("LLM_PROVIDER", "fake")
    problems = []
    if provider not in MODELS:
        problems.append(f"LLM_PROVIDER must be one of {', '.join(MODELS)}")
    if provider in KEYS and not env.get(KEYS[provider]):
        problems.append(f"{KEYS[provider]} is missing")
    pairs = [p.strip().partition(":") for p in env.get("APP_TOKENS", "").split(",") if p.strip()]
    if any(not user or len(token) < 16 for user, _, token in pairs):
        problems.append("APP_TOKENS must look like ana:token1,ben:token2 with tokens of 16 characters or more")
    if provider != "fake" and not pairs:
        problems.append("APP_TOKENS is missing: without it, strangers could spend your money")
    if problems:
        raise SystemExit("Wrong settings: " + "; ".join(problems))              # names only, never values
    return Settings(provider, env.get("LLM_MODEL") or MODELS[provider], {token: user for user, _, token in pairs},
                    env.get("DATABASE_URL", ""), float(env.get("DAILY_PER_USER", "0.01")), float(env.get("DAILY_TOTAL", "0.50")))
```

- **Everything is checked once, at the start.** A missing key stops the new version before it gets traffic, and the old one keeps running.
- **Messages contain names of settings, never values.** `repr=False` keeps tokens out of logs when someone prints the object.
- **A real model without `APP_TOKENS` is refused.** An open address with your key behind it will be found, and then strangers spend your money.

```python
# app.py: the support assistant as a web service, with every layer of this module in one place.
import asyncio
import hmac

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from cache import ExactCache
from costs import BudgetedLLM, Ledger, OverBudget
from fake_model import support_brain
from guardrails import Guard, guarded_answer
from limits import FallbackLLM, Gate, TooMany, UserQuota
from llm import AnthropicClient, FakeLLM, OpenAIClient
from prompts import load_prompt
from settings import Settings
from support import FACTS


class Question(BaseModel):
    message: str


def build_client(settings: Settings):
    if settings.provider == "anthropic":
        return AnthropicClient(settings.model)
    if settings.provider == "openai":
        return OpenAIClient(settings.model)
    return FakeLLM(support_brain)


def database_answers(url: str) -> bool:
    """True if there's no database to wait for, or if it answers a small query."""
    if not url:
        return True
    import psycopg
    try:
        with psycopg.connect(url, connect_timeout=2) as db:
            return db.execute("SELECT 1").fetchone() == (1,)
    except psycopg.Error:
        return False


def create_app(settings: Settings, client=None, quota: UserQuota | None = None, database=database_answers) -> FastAPI:
    app = FastAPI(title="Bike shop support")
    llm = ExactCache(FallbackLLM(client or build_client(settings)))
    ledger, gate, quota = Ledger(), Gate(running=5, waiting=20), quota or UserQuota(per_minute=10, burst=5)
    prompt = load_prompt("support", facts=FACTS)                # a broken prompt file stops the start, not a customer

    def who(request: Request) -> str:
        if not settings.tokens:
            return "guest"                                      # only possible with the fake model: see settings.py
        given = request.headers.get("authorization", "").removeprefix("Bearer ").encode()
        for token, user in settings.tokens.items():
            if hmac.compare_digest(given, token.encode()):
                return user
        raise HTTPException(401, "missing or wrong token")

    @app.exception_handler(TooMany)
    def too_many(request, error: TooMany):
        status = 429 if error.reason == "user quota" else 503   # 429: you. 503: us.
        return JSONResponse({"detail": error.reason}, status, {"Retry-After": str(round(error.retry_after + 0.5))})

    @app.exception_handler(OverBudget)
    def over_budget(request, error):
        return JSONResponse({"detail": "daily limit reached"}, 429)

    @app.get("/livez")
    def livez():
        return {"status": "ok"}                                 # the process answers. No database, no model call.

    @app.get("/readyz")
    def readyz():
        if not database(settings.database_url):
            raise HTTPException(503, "database not ready")
        return {"status": "ready", "prompt": prompt.id, "model": settings.model}

    @app.post("/ask")
    async def ask(question: Question, request: Request, user: str = Depends(who)):
        quota.take(user)
        guard = Guard()
        mine = BudgetedLLM(llm, ledger, user, "support", settings.daily_per_user, settings.daily_total)
        result = await gate.run(lambda: asyncio.to_thread(guarded_answer, mine, question.message, guard, prompt.text))
        request.state.log = {"user": user, "prompt": prompt.id, "category": result.category, "guard": guard.log}
        return {"category": result.category, "reply": result.reply}

    return app
```

- **`create_app` takes its parts as arguments**, so tests pass in a fake model, a small quota or a broken database.
- **`/livez` and `/readyz` are different questions.** Alive: does the process answer? Ready: should it get traffic now? Neither calls the model, because health checks run every few seconds, all day.
- **`asyncio.to_thread`** runs the blocking model call in a thread, so the server can still answer others.
- **The database isn't used for answers yet.** It's here because most AI apps need one (for search, users or the ledger), and you want to learn how the app waits for it. `psycopg` is imported only when there's an address.
- **The ledger is in memory** here, so a restart forgets it. In a real app, put that table in the database.

```python
# main.py: what the server starts
from app import create_app
from settings import load_settings

app = create_app(load_settings())
```

```python
# test_app.py: the whole service, with the fake model and no network
import pytest
from fastapi.testclient import TestClient

from app import create_app
from fake_model import support_brain
from limits import UserQuota
from llm import FakeLLM
from reliable import TransientError
from settings import Settings, load_settings

ANA, BEN = "ana-token-0123456789", "ben-token-0123456789"


def service(model=None, settings=None, **kwargs):
    model = model or FakeLLM(support_brain)
    return TestClient(create_app(settings or Settings(tokens={ANA: "ana", BEN: "ben"}), client=model, **kwargs)), model


def ask(http, message="When are you open?", token=ANA):
    return http.post("/ask", json={"message": message}, headers={"Authorization": f"Bearer {token}"})


def test_a_question_gets_an_answer_and_the_second_time_it_is_free():
    http, model = service()
    assert ask(http).json() == {"category": "other", "reply": "We're open Monday to Saturday, 9:00 to 18:00."}
    assert ask(http, token=BEN).status_code == 200 and len(model.requests) == 1


def test_strangers_get_401_and_no_model_call():
    http, model = service()
    assert ask(http, token="wrong").status_code == 401 and http.post("/ask", json={"message": "Hi"}).status_code == 401
    assert model.requests == []


def test_quota_and_budget_answer_429():
    http, _ = service(quota=UserQuota(per_minute=6, burst=1))
    assert ask(http).status_code == 200
    no = ask(http)
    assert no.status_code == 429 and 1 <= int(no.headers["retry-after"]) <= 11
    http, model = service(settings=Settings(tokens={ANA: "ana"}, daily_per_user=0.0))
    assert ask(http).status_code == 429 and model.requests == []


def test_a_provider_that_is_down_is_503_not_500():
    http, _ = service(FakeLLM([TransientError("529")]))
    assert ask(http).status_code == 503 and "529" not in ask(http).text


def test_alive_is_not_the_same_as_ready():
    http, model = service(database=lambda url: False)
    assert http.get("/livez").status_code == 200 and http.get("/readyz").status_code == 503
    assert model.requests == []                         # health checks run all day: they must be free


def test_wrong_settings_stop_the_start_and_show_no_secrets():
    with pytest.raises(SystemExit) as stop:
        load_settings({"LLM_PROVIDER": "anthropic", "APP_TOKENS": "ana:short"})
    assert "ANTHROPIC_API_KEY is missing" in str(stop.value) and "short" not in str(stop.value)
    good = load_settings({"APP_TOKENS": f"ana:{ANA}"})
    assert good.tokens == {ANA: "ana"} and ANA not in repr(good)
```

## Packages: `pyproject.toml` and `uv.lock`

```toml
# pyproject.toml: what the app needs. uv writes the exact versions to uv.lock.
[project]
name = "prod-lab"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
    "anthropic",
    "fastapi",
    "openai",
    "opentelemetry-sdk",
    "psycopg[binary]",
    "pydantic",
    "uvicorn",
]

[dependency-groups]
dev = ["httpx", "mypy", "pytest", "pyyaml", "ruff"]

[tool.uv]
package = false             # an app with plain files, not a library to install
```

`uv lock` works out the exact version of every package, and of the packages they need, and writes them with checksums to `uv.lock`. **Commit that file.** The `dev` group holds the tools that only you and CI need.

## The Dockerfile

```dockerfile
# Dockerfile: stage 1 installs the packages with uv, stage 2 is what you ship.
FROM ghcr.io/astral-sh/uv:0.14.0-python3.14-trixie-slim AS builder
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=0
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev

FROM python:3.14-slim-trixie
RUN groupadd --system --gid 999 app && useradd --system --gid 999 --uid 999 --create-home app
WORKDIR /app
COPY --from=builder /app/.venv /app/.venv
COPY *.py ./
COPY prompts ./prompts
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
    CMD ["python", "-c", "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", 8000)}/livez', timeout=2)"]
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
```

Line by line, the parts that matter:

- **The first stage** starts from an image that has `uv` and Python 3.14. `0.14.0` is a fixed version. With `latest` your build can change overnight.
- **`COPY pyproject.toml uv.lock` before the code.** While these two files stay the same, Docker reuses the installed packages from its cache, and a build takes seconds.
- **`--mount=type=cache`** keeps uv's downloads between builds and outside the image.
- **`UV_COMPILE_BYTECODE=1`** makes the first start faster. `UV_PYTHON_DOWNLOADS=0` makes uv use the Python of the image, so both stages have the same one.
- **The second stage** must have the same Python version and the same system (3.14 on Debian "trixie"), because the virtual environment points to it.
- **`USER app`**: if someone breaks into the app, they aren't root in the container.
- **`exec uvicorn`**: the server replaces the shell and gets the stop signal, so it can finish running requests. Many platforms choose the port and pass it in `PORT`.

```text
# Everything is ignored, then we let in what the image needs.
*
!pyproject.toml
!uv.lock
!*.py
test_*.py
conftest.py
!prompts
```

This file ignores everything and then lets in what's needed. The usual way (a list of things to leave out) fails on the day somebody adds a new secret file.

## Compose: the app with Postgres and pgvector

Compose is for your own computer: GitHub Actions and Render don't use this file here. Without Docker, read it and answer the three questions in the practice.

```yaml
# compose.yaml: the app and its database on your computer, with one command
services:
  app:
    build: .
    ports: ["127.0.0.1:8000:8000"]
    environment:
      LLM_PROVIDER: ${LLM_PROVIDER:-fake}
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY:-}
      APP_TOKENS: ${APP_TOKENS:-}
      DATABASE_URL: postgresql://postgres:${DB_PASSWORD:?set DB_PASSWORD in .env}@db:5432/postgres
    depends_on:
      db:
        condition: service_healthy

  db:
    image: pgvector/pgvector:pg19-trixie
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD:?set DB_PASSWORD in .env}
    volumes: ["db-data:/var/lib/postgresql"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  db-data:
```

- **`db:5432`**: inside Compose, containers reach each other by name. `localhost` would be the app's own container.
- **`condition: service_healthy`** waits until `pg_isready` says yes.
- **The database has no `ports`**, so only the app can reach it. The app listens on `127.0.0.1` of your computer only.
- **`:?`** stops with a message if `DB_PASSWORD` is missing from your `.env`. Compose reads `.env` by itself. It's ignored by Git **and** by the image.
- **The volume** keeps your data when you remove the container. From Postgres 18 on, it's mounted at `/var/lib/postgresql`. With older versions it was `/var/lib/postgresql/data`, so don't copy that line from an old example.

For vectors, run `CREATE EXTENSION IF NOT EXISTS vector` once, as in the pgvector lesson.

## Check the files without Docker

```python
# test_image.py: check the files around the image, without Docker
from fnmatch import fnmatch
from pathlib import Path

import yaml


def ignored(path: str) -> bool:
    """A small version of Docker's rule: the last line that matches decides."""
    result = False
    for line in Path(".dockerignore").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#") and fnmatch(path, line.lstrip("!")):
            result = not line.startswith("!")
    return result


def test_secrets_and_tests_stay_out_of_the_image():
    for name in (".env", ".git", ".venv", "traces.jsonl", "test_app.py", "golden.jsonl"):
        assert ignored(name), name
    for name in ("app.py", "main.py", "uv.lock", "prompts"):
        assert not ignored(name), name


def test_the_image_does_not_run_as_root_and_hides_no_key_in_it():
    text = Path("Dockerfile").read_text(encoding="utf-8")
    assert text.rindex("\nUSER app") > text.rindex("\nFROM")
    assert "API_KEY" not in text and "COPY . " not in text


def test_the_database_is_not_open_to_the_network():
    services = yaml.safe_load(Path("compose.yaml").read_text(encoding="utf-8"))["services"]
    assert "ports" not in services["db"] and services["app"]["ports"][0].startswith("127.0.0.1:")
    assert services["app"]["depends_on"]["db"]["condition"] == "service_healthy"
```

These tests read text. They don't prove that the image builds. They do catch the mistakes that hurt most, on each push, in milliseconds.

**What was checked:** the app, its tests, the health check command and `uv lock` were run for this course (on Windows, with the fake model), and the image names were looked up in December 2026. **Not run:** `docker build`, `docker compose up` and the connection to a real Postgres, because the course
machine has no Docker. The CI lesson builds the image on GitHub's machines. If something differs for you, read the first error from the top.

## AI apps and big images

This app is small because the model runs at the provider. Local models change that: PyTorch with GPU support needs several gigabytes. Ask for the CPU version if you have no GPU, and don't bake model files into the image. Download them to a volume, or run the model in its own container (such as
Ollama) and talk to it over HTTP.

## Common mistakes

- A key passed as `ARG` or `ENV` in the Dockerfile. It stays in the image's history, also if a later line removes it.
- `pip install` without versions in the Dockerfile. Every build is a different app.
- Alpine images for Python. Many packages have no ready files for it and must be compiled. A `slim` image is the easier choice.
- Saving uploads or a SQLite file in the container and losing it with the next release.

## Interview questions

**1. Walk me through your Dockerfile for a Python service.**
Two stages. The first copies the project file and the lock file and runs `uv sync --locked --no-dev`. The second starts from the same slim Python, copies the virtual environment and the code, switches to a normal user, has a health check and starts uvicorn on
the port from the environment.

**2. How do you make builds fast?**
Copy the dependency files before the code, so that layer is reused, and keep the package cache in a cache mount. In CI, save the cache between runs.

**3. How do you keep secrets out of an image?**
An allow-list in `.dockerignore`, no `ARG` or `ENV` for secrets, and values given at run time by the platform. For secrets needed during a build there are secret mounts, which aren't saved in a layer.

**4. The app starts before the database is ready. What do you do?**
Compose waits for the database's health check. The app also reports "not ready" until it can run a small query, because a database can go away later too.

**5. Liveness and readiness: what's the difference?**
Liveness asks if the process works, and a failure means restart it. Readiness asks if it should get traffic, and a failure means wait. If liveness checks the database, a database problem restarts all your healthy apps.

## Predict the output

```python
layers = ["FROM python", "COPY uv.lock", "RUN uv sync", "COPY *.py", "CMD"]

def rebuilt(changed):
    first = next(i for i, layer in enumerate(layers) if changed in layer)
    return layers[first:]

print(len(rebuilt("*.py")), "RUN uv sync" in rebuilt("*.py"))
print(len(rebuilt("uv.lock")), "RUN uv sync" in rebuilt("uv.lock"))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 False
4 True
```

Docker builds again from the first changed layer to the end. A code change doesn't touch the installed packages. A new lock file does, and that's right. If the code were copied first, every small change would install everything again.
