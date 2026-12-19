# Deploy: from your laptop to an address on the internet

## 5-minute revision card

**Key rules**

- The same image goes everywhere. Only the **environment variables** differ.
- The platform sends traffic to the new version only when its **health check** is green. Until then the old one keeps working.
- Secrets live in the platform's secret settings. Not in Git, not in the image, not in a log.
- One line of JSON for each request, with a **request id** that the user can read to you.
- After each release run a **smoke test** against the real address. Know how to go back before you need it.

**3 gotchas**

- Free servers fall asleep. The first request after a break can take about a minute.
- The container's disk is empty after each release. Databases and uploads need another home.
- A health check that calls the model. It costs money all day, and when the provider has a problem, your app gets restarted for nothing.

**3 interview one-liners**

- *What's a zero-downtime deploy?* Start the new version next to the old one, check it, move the traffic, then stop the old one.
- *What's a smoke test?* A few quick checks on the real system right after a release: is it up, does the main thing work, is it closed to strangers?
- *Rollback or fix forward?* Go back first if users are hurt. Look for the cause when it's calm.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **relay race**. The new runner is already at full speed before the old one lets go of the stick. If the new one stumbles, the old one just keeps running. A bad deploy is a race where the old runner sits down first and hopes.

## Logs you can use

```python
# logs.py: one line of JSON for each request, on the screen. The platform collects it.
import json
import logging
import sys
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

log = logging.getLogger("requests")


def setup_logs() -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(logging.Formatter("%(message)s"))
    log.handlers[:] = [handler]
    log.setLevel(logging.INFO)
    log.propagate = False


def add_request_log(app: FastAPI) -> None:
    @app.middleware("http")
    async def one_line(request: Request, call_next):
        request_id, start = uuid.uuid4().hex[:12], time.perf_counter()
        error = None
        try:
            response = await call_next(request)
        except Exception as problem:                        # our bug: the log gets the type, the user gets an id
            error = type(problem).__name__
            response = JSONResponse({"detail": "something went wrong", "request_id": request_id}, 500)
        response.headers["X-Request-ID"] = request_id
        if request.url.path not in ("/livez", "/readyz") or response.status_code >= 400:
            entry = {"request_id": request_id, "method": request.method, "path": request.url.path,
                     "status": response.status_code, "ms": round((time.perf_counter() - start) * 1000)}
            if error:
                entry["error"] = error
            log.info(json.dumps(entry | getattr(request.state, "log", {})))
        return response
```

- **It prints to the screen.** The platform collects it. A log file in a container is gone with the container.
- **JSON**, so you can search for `status=503` or sum up `ms`.
- **The request id** is in the log and in the answer (`X-Request-ID`). A user sends it to you, and you find the one line out of a million.
- **A crash** gives the user an id and "something went wrong". The log has the type of the error, not its text, because that can hold personal data.
- **Health checks are logged only when they fail.** Otherwise they're 99% of your log.
- `app.py` puts the user, the prompt id and the guardrail results in `request.state.log`. No message text.

`main.py` now switches it on:

```python
# main.py: what the server starts
from app import create_app
from logs import add_request_log, setup_logs
from settings import load_settings

setup_logs()
app = create_app(load_settings())
add_request_log(app)
```

Two requests to the real server (`uvicorn main:app`) look like this:

```text
{"request_id": "08a9d62f6a79", "method": "POST", "path": "/ask", "status": 401, "ms": 1}
{"request_id": "bc611882e3dd", "method": "POST", "path": "/ask", "status": 200, "ms": 7, "user": "ana", "prompt": "support@v1#51ab8453", "category": "other", "guard": []}
```

## Where to put it

For a learning project you want three things: it runs a Dockerfile, it's free, and it can't surprise you with a bill.

| | Good | Think about |
|---|---|---|
| **Render** (free web service) | builds your Dockerfile from GitHub, secrets, health checks | sleeps after 15 minutes without traffic, about a minute to wake up; free Postgres ends after 30 days |
| **Hugging Face Spaces** (Docker) | made for AI demos, easy to show | check who can see it; it expects port 7860 unless you set `app_port` |
| **Google Cloud Run** and similar | scales to zero, has a free amount | needs a credit card and more set-up, so set a budget alarm |
| your own small server | full control | you do the updates and the security |

(Checked December 2026. Free offers change often, so read the current page.) The example uses Render because it needs the fewest steps. The ideas are the same everywhere.

```yaml
# render.yaml: the service as a file in Git, instead of clicks in a dashboard
services:
  - type: web
    runtime: docker
    name: prod-lab
    plan: free
    branch: main
    autoDeployTrigger: checksPass     # deploy only when CI is green
    healthCheckPath: /readyz
    envVars:
      - key: LLM_PROVIDER
        value: fake
      - key: DAILY_TOTAL
        value: "0.50"
      - key: APP_TOKENS
        sync: false                   # you type it in the dashboard. It never goes into Git.
```

- **`autoDeployTrigger: checksPass`**: a push to `main` goes live only after your CI is green.
- **`healthCheckPath: /readyz`**: Render asks this path. A new version must answer with 2xx or 3xx before it gets traffic. If it isn't ready after 15 minutes, the deploy stops and the old version stays.
- **The trade-off**: Render uses the same path for running servers and restarts one that keeps failing. So a long database problem can restart healthy apps. With a platform that has two checks, use `/livez` for "restart" and `/readyz` for "send traffic".
- **`sync: false`**: the file only says that the variable exists. You type the value in the dashboard.

## Step by step

1. Push the project to GitHub. First look at `git status`, and run the key scan from the CI lesson's assignment.
2. In Render: New, Blueprint, choose the repository. It reads `render.yaml` and asks for `APP_TOKENS`.
3. Make a token on your own computer: `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Enter `yourname:` followed by the token.
4. Wait for the build, then run the smoke test with the address you get.
5. **Stay on the fake model** until all of this works. Then decide if you want a real one.

### A real model, optional

Add `LLM_PROVIDER` and the key as secrets in the dashboard. Before you do, check this list:

- `APP_TOKENS` is set (the app refuses to start without it)
- `DAILY_TOTAL` is an amount you can lose without pain
- a hard spending limit is set at the provider, on a key used only for this app
- you know where to switch the key off

In this app the ledger is in memory, so a restart sets the daily amount back to zero. That's why the limit at the provider isn't optional.

## The smoke test

```python
# smoke.py: after every release, ask the real address the questions that matter most
import os
import sys
import time

import httpx


def wait_until_ready(http: httpx.Client, seconds: float, sleep=time.sleep) -> None:
    """A free server may be asleep: give it time to start."""
    end = time.monotonic() + seconds
    while True:
        try:
            if http.get("/readyz").status_code == 200:
                return
        except httpx.TransportError:
            pass
        if time.monotonic() > end:
            raise SystemExit("FAIL: not ready in time")
        sleep(2)


def smoke(http: httpx.Client, token: str) -> list[str]:
    """What's wrong. An empty list means the release works."""
    problems = []
    question = {"message": "When are you open?"}
    if token and http.post("/ask", json=question).status_code != 401:
        problems.append("a stranger can use /ask")
    reply = http.post("/ask", json=question, headers={"Authorization": f"Bearer {token}"} if token else {})
    if reply.status_code != 200 or "Monday" not in reply.json().get("reply", ""):
        problems.append(f"/ask gave {reply.status_code}")
    if "x-request-id" not in reply.headers:
        problems.append("no request id")
    return problems


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: python smoke.py https://your-service.example")
    with httpx.Client(base_url=sys.argv[1], timeout=30) as client:
        wait_until_ready(client, 120)
        found = smoke(client, os.environ.get("SMOKE_TOKEN", ""))
    print("\n".join(f"FAIL: {p}" for p in found) or "OK")
    sys.exit(1 if found else 0)
```

It waits for a sleeping server, and it tries the door as a stranger first. **A release that lets everyone in is broken**, also when every answer is right. Give it your token in the environment, not as an argument, because arguments end up in your shell's history:

```text
$ python smoke.py http://127.0.0.1:8000
OK
```

```python
# test_release.py: logs, the smoke test and the deploy file
import json
import logging
from pathlib import Path

import pytest
import yaml
from fastapi.testclient import TestClient

from app import create_app
from fake_model import support_brain
from llm import FakeLLM
from logs import add_request_log, log
from settings import Settings
from smoke import smoke, wait_until_ready

TOKEN = "ana-token-0123456789"


@pytest.fixture
def lines(monkeypatch):
    """The log lines, as dictionaries."""
    seen: list[dict] = []

    class Keep(logging.Handler):
        def emit(self, record):
            seen.append(json.loads(record.getMessage()))
    monkeypatch.setattr(log, "handlers", [Keep()])
    monkeypatch.setattr(log, "level", logging.INFO)
    return seen


def service(model=None, **kwargs):
    app = create_app(Settings(tokens={TOKEN: "ana"}), client=model or FakeLLM(support_brain), **kwargs)
    add_request_log(app)
    return TestClient(app)


def test_the_smoke_test_passes_on_a_good_release(lines):
    assert smoke(service(), TOKEN) == []
    assert [entry["status"] for entry in lines] == [401, 200]


def test_the_smoke_test_notices_a_bad_release(lines):
    assert "/ask gave 503" in smoke(service(FakeLLM([TimeoutError("down")])), TOKEN)


def test_a_log_line_helps_without_keeping_the_message(lines):
    reply = service().post("/ask", json={"message": "I'm ana@example.com. When are you open?"},
                           headers={"Authorization": f"Bearer {TOKEN}"})
    entry = lines[-1]
    assert entry["request_id"] == reply.headers["x-request-id"] and entry["user"] == "ana" and "ms" in entry
    assert entry["guard"] == [{"check": "redacted_input", "detail": ["EMAIL"]}]
    assert "example.com" not in json.dumps(entry) and TOKEN not in json.dumps(entry)


def test_health_checks_are_logged_only_when_they_fail(lines):
    service().get("/readyz")
    assert lines == []
    service(database=lambda url: False).get("/readyz")
    assert lines[0]["status"] == 503


def test_a_crash_gives_the_user_an_id_and_no_details(lines):
    reply = service(FakeLLM([KeyError("secret detail")])).post(
        "/ask", json={"message": "Hi"}, headers={"Authorization": f"Bearer {TOKEN}"})
    assert reply.status_code == 500 and "secret" not in reply.text
    assert lines[0]["error"] == "KeyError" and lines[0]["request_id"] == reply.json()["request_id"]


def test_waiting_for_a_server_that_never_comes_ends():
    with pytest.raises(SystemExit):
        wait_until_ready(service(database=lambda url: False), seconds=-1)


def test_the_deploy_file_has_no_secret_and_points_to_a_real_check():
    web = yaml.safe_load(Path("render.yaml").read_text(encoding="utf-8"))["services"][0]
    assert web["healthCheckPath"] in {getattr(r, "path", "") for r in create_app(Settings()).routes}
    for var in web["envVars"]:
        if "TOKEN" in var["key"] or "KEY" in var["key"]:
            assert var.get("sync") is False and "value" not in var
```

## When it goes wrong

Write this page **before** the first release, and keep it in the repository:

1. **How do I see it?** Address of the logs, the traces and the provider's status page.
2. **How do I go back?** In Render: open the last good deploy and choose rollback. For a bad prompt: `PROMPT_SUPPORT=v1` in the settings.
3. **How do I stop the spending?** Switch off the key at the provider.
4. **Whom do I tell?** And what do users see meanwhile?

One thing makes going back hard: a change to the database. Add new columns first, use them in a second release, and delete old ones much later. Then the old version still works with the new database.

## What was run for this course

The server, the smoke test and all tests ran on a local computer with the fake model. **Not run:** the deploy to Render or another platform. `render.yaml` follows its documentation from December 2026.

## Common mistakes

- Debug mode or automatic reload in production.
- A secret "only for a moment" in `render.yaml`. Git remembers it for ever. If it happens, make a new key. Deleting the line isn't enough.
- Releasing on Friday evening, with nobody watching on Saturday.
- No one looks at the logs until a user complains. Set one alert: too many 5xx answers.

## Interview questions

**1. How do you deploy your AI service?**
CI checks the code and builds the image. A green `main` triggers the deploy. The platform starts the new container, waits for the readiness check, moves the traffic, and then I run a smoke test on the real address.

**2. What's in your health check, and what isn't?**
Liveness: the process answers. Readiness: settings are loaded and the database answers a tiny query. Never a model call: that costs money and ties my app to the provider's bad days.

**3. How do you manage secrets?**
In the platform's secret store, given as environment variables at run time. One key for each environment, with small rights and a spending limit, and a plan to replace it.

**4. A release makes answers worse but nothing crashes. How do you notice, and what do you do?**
Error rates stay normal, so I watch quality signals for each prompt version: thumbs down, handovers, blocked replies. I set the prompt back to the old version, then add the bad cases to the golden set.

**5. What should a log line for an AI request contain?**
Time, request id, path, status, duration, user or tenant id, prompt version, model, tokens or cost, and which guardrail fired. No message text and no tokens for login.

## Predict the output

```python
import json

entry = {"request_id": "a1", "status": 200}
extra = {"user": "ana", "status": 503}
print(json.dumps(entry | extra))

answers = [503, 503, 200]
tries = 0
for status in answers:
    tries += 1
    if status == 200:
        break
print("ready after", tries, "tries,", (tries - 1) * 2, "seconds of waiting")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{"request_id": "a1", "status": 503, "user": "ana"}
ready after 3 tries, 4 seconds of waiting
```

With `|` the right side wins, and the key keeps its old place. So don't let extra fields have the same names as your standard ones. The waiting loop sleeps 2 seconds between tries: twice for three tries.
