# Testing APIs and LLM calls: TestClient, fake transports and async tests

## 5-minute revision card

**Key rules**

- `TestClient(app)` calls your FastAPI app in-process: no server, no port.
- Swap collaborators with `app.dependency_overrides[get_x] = lambda: fake`, and **clear** it after each test (a fixture does this).
- `httpx.MockTransport(handler)` answers HTTP calls with your own function: test the real client code with no network.
- Async tests: `@pytest.mark.asyncio` (pytest-asyncio) and `httpx.AsyncClient(transport=httpx.ASGITransport(app=app))`.
- Tests that call a real model are opt-in: `@pytest.mark.skipif(not os.environ.get("RUN_LIVE_LLM"), ...)`.

**3 gotchas**

- A leftover dependency override makes later tests pass or fail for the wrong reason.
- Checking only the response, not the request your code sent. Bugs in prompts live in the request.
- Asserting the exact wording of a real model's answer. It changes between runs; check shape and key facts.

**3 interview one-liners**

- *How do you unit-test code that calls an LLM?* Replace the HTTP layer or the client with a fake that returns fixed replies and records the requests.
- *What do you test with the real model, then?* A few slow, opt-in smoke tests, plus evaluations ("Evals in CI", module F), not unit tests.
- *How do you test error handling?* Make the fake return 429, 500 or raise a connection error, and assert your API's response.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

Your service is a **restaurant**, the LLM provider is a **supplier**. To test the kitchen you don't need real
deliveries: you hire an actor (the fake transport) who plays the supplier. They hand over exactly the parcel the
script says, or play the supplier being late, rude or closed. And they keep a copy of every order the kitchen
sent, so you can check the kitchen ordered the right thing.

Unit tests with fakes are fast, free and repeatable. Real-model checks are a separate, smaller, opt-in layer.

## Coming from JavaScript

| Node | Python |
|---|---|
| `supertest(app).post("/ask")` | `TestClient(app).post("/ask")` |
| `jest.mock("./llm")` | `app.dependency_overrides[get_llm] = ...` |
| `nock` / `msw` to fake HTTP | `httpx.MockTransport` (built in) or `respx` |
| `async` Jest tests | `@pytest.mark.asyncio` async tests |
| `test.skip` when no key | `pytest.mark.skipif(...)` |

## The service under test

```python
# app.py
import os
from typing import Annotated

import httpx
from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field


class LLMClient:
    """Calls an OpenAI-compatible chat endpoint. Tests pass a fake transport, so nothing leaves the machine."""

    def __init__(self, base_url: str, api_key: str, transport: httpx.BaseTransport | None = None):
        self.http = httpx.Client(base_url=base_url, headers={"Authorization": f"Bearer {api_key}"},
                                 timeout=30, transport=transport)

    def complete(self, prompt: str) -> str:
        r = self.http.post("/chat/completions",
                           json={"model": os.environ.get("LLM_MODEL", "gemma3:1b"),
                                 "messages": [{"role": "user", "content": prompt}]})
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]


def get_llm() -> LLMClient:
    # Defaults to a local Ollama server; set LLM_BASE_URL and LLM_API_KEY for a hosted provider.
    return LLMClient(os.environ.get("LLM_BASE_URL", "http://localhost:11434/v1"),
                     os.environ.get("LLM_API_KEY", "none"))


class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


app = FastAPI()


@app.post("/ask")
def ask(body: AskIn, llm: Annotated[LLMClient, Depends(get_llm)]):
    try:
        return {"answer": llm.complete(body.question)}
    except httpx.HTTPStatusError as e:
        raise HTTPException(502, f"model provider returned {e.response.status_code}")
    except httpx.TransportError:
        raise HTTPException(504, "model provider unreachable")
```

The provider's errors are translated into our own: 502 when the provider answered badly, 504 when it couldn't be
reached. Clients of our API never see the provider's raw error (which may include details you don't want to leak).

## Shared fixtures in conftest.py

```python
# conftest.py
import httpx
import pytest
from fastapi.testclient import TestClient

from app import LLMClient, app, get_llm


def fake_provider(reply="Paris", status=200):
    """A transport that answers like an OpenAI-compatible API, and records every request it gets."""
    seen = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        if status != 200:
            return httpx.Response(status, json={"error": "simulated failure"})
        return httpx.Response(200, json={"choices": [{"message": {"role": "assistant", "content": reply}}]})

    return httpx.MockTransport(handler), seen


@pytest.fixture
def client():
    yield TestClient(app)
    app.dependency_overrides.clear()          # never leak an override into the next test


@pytest.fixture
def use_provider():
    """Call use_provider(reply=..., status=...) in a test to point /ask at a fake provider."""
    def install(**kwargs):
        transport, seen = fake_provider(**kwargs)
        app.dependency_overrides[get_llm] = lambda: LLMClient("https://llm.test/v1", "test-key", transport)
        return seen
    return install
```

The `client` fixture's code after `yield` runs after each test, even a failing one: that's the cleanup.
`use_provider` is a **factory fixture**: it returns a function, so each test chooses its own reply or failure.

## Worked example: test the route, the request and the failures

```python
# test_app.py
import json

import httpx
import pytest

from app import LLMClient, app, get_llm


def test_answer(client, use_provider):
    seen = use_provider(reply="Paris")
    r = client.post("/ask", json={"question": "Capital of France?"})
    assert r.status_code == 200
    assert r.json() == {"answer": "Paris"}
    sent = json.loads(seen[0].content)                          # what our code sent to the provider
    assert sent["messages"] == [{"role": "user", "content": "Capital of France?"}]
    assert seen[0].headers["Authorization"] == "Bearer test-key"


def test_provider_error_becomes_502(client, use_provider):
    use_provider(status=500)
    assert client.post("/ask", json={"question": "hi"}).status_code == 502


def test_provider_down_becomes_504(client):
    def down(request):
        raise httpx.ConnectError("connection refused", request=request)

    app.dependency_overrides[get_llm] = lambda: LLMClient("https://llm.test/v1", "k", httpx.MockTransport(down))
    assert client.post("/ask", json={"question": "hi"}).status_code == 504


@pytest.mark.parametrize("question", ["", "x" * 2001])
def test_rejects_bad_questions(client, question):
    assert client.post("/ask", json={"question": question}).status_code == 422
```

This tests the **real** `LLMClient` code (URL, headers, JSON body, parsing the reply) with only the network
replaced. That's better than replacing the whole client, which would leave all of that untested.

## Async tests

```python
# test_async.py
import httpx
import pytest

from app import app


@pytest.mark.asyncio
async def test_openapi_lists_ask():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        r = await ac.get("/openapi.json")
    assert r.status_code == 200
    assert "/ask" in r.json()["paths"]
```

You need async tests when the code under test is async (an async LLM client, `asyncio.gather` over several calls).
`pytest-asyncio` runs each marked test in an event loop. `TestClient` stays the simple choice for plain route tests.

## Opt-in tests against a real model

```python
# test_live.py
import os

import pytest

from app import get_llm

live = pytest.mark.skipif(not os.environ.get("RUN_LIVE_LLM"), reason="set RUN_LIVE_LLM=1 to call a real model")


@live
def test_real_model_answers():
    answer = get_llm().complete("Reply with the single word: pong")
    assert "pong" in answer.lower()
```

By default it's skipped, so the suite stays free and offline. To run it you need a model (see the lab's optional
step). Check loose things (a word appears, JSON parses), never an exact sentence.

## Common mistakes

- Replacing the whole LLM client in every test, so the code that builds requests is never tested.
- Forgetting to clear `dependency_overrides`.
- Real API keys in test files. Fakes need none; live tests read keys from the environment.
- Live-model tests in the default run: slow, flaky, and they cost money on every commit.
- Using `time.sleep` in tests to "wait for" something. Fake the clock or the slow part instead.

## Interview questions

**1. How would you test a FastAPI endpoint that calls an LLM?**
Override the dependency that provides the LLM client with one built on a fake transport (or a fake client), call the endpoint with TestClient, and assert both the response and the request that was sent.

**2. Why fake the transport rather than the client?**
The client's own logic (URL, headers, payload, parsing, error handling) then runs for real in the test; only the network is replaced.

**3. How do you test retries and failures?**
Make the fake return error statuses or raise transport errors in sequence, count the calls, and assert the final outcome and the number of attempts.

**4. When do you need pytest-asyncio?**
When the test itself must `await` something: async functions, async clients, or ASGI apps called through `httpx.AsyncClient`.

**5. How do you keep expensive tests out of the normal run?**
Mark them (`skipif` on an environment variable, or a custom marker deselected by default) and run them on demand or on a schedule.

## Predict the output

```python
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

def get_greeting():
    return "hello"

@app.get("/greet/{name}")
def greet(name: str, greeting: str = Depends(get_greeting)):
    return {"text": f"{greeting} {name}"}

client = TestClient(app)
print(client.get("/greet/asha").json())
app.dependency_overrides[get_greeting] = lambda: "hi"
print(client.get("/greet/asha").json())
app.dependency_overrides.clear()
print(client.get("/greet/ravi").json()["text"])
print(client.get("/greet").status_code)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{'text': 'hello asha'}
{'text': 'hi asha'}
hello ravi
404
```

The override replaces `get_greeting` until it's cleared. `/greet` without a name matches no route, so it's a 404
(not a 422: the path itself doesn't exist).
