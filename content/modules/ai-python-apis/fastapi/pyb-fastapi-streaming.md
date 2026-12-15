# FastAPI async and streaming: StreamingResponse, server-sent events and background tasks

## 5-minute revision card

**Key rules**

- `async def` routes run on the event loop: only `await` async libraries inside them. Plain `def` routes run in a thread pool, so blocking code is OK there.
- `StreamingResponse(generator, media_type=...)` sends each yielded chunk as soon as it's ready.
- Server-sent events (SSE): `media_type="text/event-stream"`, and each event is `data: <text>` followed by a blank line.
- Clients read streams with `httpx` `client.stream(...)` + `iter_lines()`; browsers with `fetch` + a reader (or `EventSource` for GET).
- `BackgroundTasks.add_task(func, ...)` runs `func` after the response has been sent: logging, emails, cache writes.

**3 gotchas**

- `time.sleep` or a sync SDK call inside `async def` freezes **every** request on that server process.
- Forgetting the blank line (`\n\n`) after each SSE event: the client never sees the event end.
- Background tasks die with the process. For important or long jobs, use a real queue.

**3 interview one-liners**

- *Why stream LLM replies?* Time to first token matters more than total time: users see text in under a second instead of waiting 15.
- *SSE vs WebSockets?* SSE is one-way, server to client, over plain HTTP; WebSockets are two-way. Chat streaming only needs SSE.
- *`def` or `async def`?* `async def` when you await async I/O; `def` when you call blocking libraries.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A normal response is **mailing a finished letter**: nothing arrives until the whole thing is written. A streamed
response is **reading the letter aloud on the phone as you write it**. The total time is the same, but the
listener hears the first words immediately. LLMs produce text a few tokens at a time, so streaming them is natural.

Server-sent events are just a **format for those phone calls**: each piece is a line starting with `data:`, and a
blank line means "that piece is complete".

## Coming from Express

| Express | FastAPI |
|---|---|
| `res.write(chunk)` ... `res.end()` | `yield chunk` in a generator passed to `StreamingResponse` |
| `res.setHeader("Content-Type", "text/event-stream")` | `media_type="text/event-stream"` |
| `setImmediate` / fire-and-forget after `res.json` | `BackgroundTasks` |
| Everything is async by default | You choose `def` or `async def` per route |

## def vs async def

```python
@app.get("/sync")
def sync_route():
    time.sleep(1)              # OK: runs in a worker thread
    return {"ok": True}

@app.get("/async")
async def async_route():
    await asyncio.sleep(1)     # OK: yields to the event loop
    return {"ok": True}

@app.get("/broken")
async def broken_route():
    time.sleep(1)              # BAD: blocks the event loop, every other request waits
    return {"ok": True}
```

With async LLM clients (`AsyncClient`, `await client.chat(...)`), write `async def` routes. With a sync SDK, write
`def` routes and let FastAPI's thread pool handle it.

## Streaming with server-sent events

```python
# app.py
import asyncio
import json

from fastapi import BackgroundTasks, FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI()
LOG: list[dict] = []


class ChatIn(BaseModel):
    prompt: str


async def fake_tokens(prompt: str):
    # Stands in for a real streaming LLM client.
    for word in f"Here is a streamed answer to: {prompt}".split():
        await asyncio.sleep(0.05)
        yield word + " "


def sse(data: dict) -> str:
    return f"data: {json.dumps(data)}\n\n"


@app.post("/chat/stream")
async def chat_stream(body: ChatIn):
    async def events():
        async for token in fake_tokens(body.prompt):
            yield sse({"delta": token})
        yield sse({"done": True})

    return StreamingResponse(events(), media_type="text/event-stream")


def log_request(prompt: str, chars: int) -> None:
    LOG.append({"prompt": prompt, "chars": chars})


@app.post("/chat")
async def chat(body: ChatIn, background: BackgroundTasks):
    text = "".join([token async for token in fake_tokens(body.prompt)]).strip()
    background.add_task(log_request, body.prompt, len(text))
    return {"answer": text}


@app.get("/log")
def read_log():
    return LOG


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app")
```

Each event carries a small JSON object: `{"delta": "Here "}` for a piece, `{"done": true}` at the end. Sending JSON
(not raw text) lets you add fields later, like token counts or an error, without breaking clients.

## Reading the stream from Python

```python
# client.py
import json

import httpx

with httpx.stream("POST", "http://127.0.0.1:8000/chat/stream", json={"prompt": "What is SSE?"}, timeout=30) as r:
    r.raise_for_status()
    for line in r.iter_lines():
        if not line.startswith("data: "):
            continue
        event = json.loads(line.removeprefix("data: "))
        if event.get("done"):
            print()
            break
        print(event["delta"], end="", flush=True)
```

`flush=True` makes each piece appear right away instead of when the line ends. In a browser you'd read
`response.body.getReader()` from `fetch` and append each delta to the page.

## Background tasks

In `/chat`, the answer goes back to the client first; `log_request` runs right after. Use this for quick follow-up
work that the client shouldn't wait for. It runs in the same process, so if the server restarts the task is
lost: for anything important (billing, emails that must go out) use a queue.

## Worked example: test the stream

```python
# test_app.py
import json

from fastapi.testclient import TestClient

from app import LOG, app

client = TestClient(app)


def read_events(response):
    return [json.loads(line[6:]) for line in response.iter_lines() if line.startswith("data: ")]


def test_stream_sends_deltas_then_done():
    with client.stream("POST", "/chat/stream", json={"prompt": "hi"}) as r:
        assert r.headers["content-type"].startswith("text/event-stream")
        events = read_events(r)
    assert events[-1] == {"done": True}
    text = "".join(e["delta"] for e in events[:-1])
    assert text.strip() == "Here is a streamed answer to: hi"


def test_background_log():
    LOG.clear()
    r = client.post("/chat", json={"prompt": "hello"})
    assert r.json()["answer"].endswith("hello")
    assert LOG == [{"prompt": "hello", "chars": len(r.json()["answer"])}]
```

`TestClient` runs background tasks before returning, so the log entry is already there when the test checks.
Joining the deltas and comparing with the full text is the key streaming test: no piece lost or duplicated.

## Common mistakes

- Blocking calls inside `async def` routes.
- SSE events without the trailing blank line, or with newlines inside the data (JSON-encode it).
- Not sending a final "done" event, so clients can't tell a finished stream from a dropped connection.
- Putting slow, important work in `BackgroundTasks`.
- Buffering proxies (some nginx setups) that hold the stream until it ends. Look for "proxy buffering" when streaming works locally but not in production.

## Interview questions

**1. When should a FastAPI route be `async def`?**
When it awaits async I/O (async HTTP or database clients). If it calls blocking libraries, use `def` so FastAPI runs it in a thread pool.

**2. How do you stream an LLM reply to a browser?**
Return a `StreamingResponse` with `text/event-stream`, yielding `data: {json}\n\n` for each chunk from the model's streaming API, plus a final done event; the browser reads the stream and appends deltas.

**3. What's the SSE format?**
Text lines; each event is one or more `data:` lines followed by a blank line. Optional `event:`, `id:` and `retry:` fields exist.

**4. What are BackgroundTasks for, and their limit?**
Small jobs after the response, in the same process. They aren't durable or retried; use a task queue for critical work.

**5. How do you test a streaming endpoint?**
With `TestClient.stream(...)`, read lines, parse the events, check the content type, the order, the final event and that the joined deltas equal the expected text.

## Predict the output

```python
import json

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/count")
def count():
    def gen():
        for n in range(3):
            yield f"data: {json.dumps({'n': n})}\n\n"
    return StreamingResponse(gen(), media_type="text/event-stream")

client = TestClient(app)
with client.stream("GET", "/count") as r:
    print(r.headers["content-type"])
    events = [json.loads(line[6:]) for line in r.iter_lines() if line.startswith("data: ")]
print(events)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
text/event-stream; charset=utf-8
[{'n': 0}, {'n': 1}, {'n': 2}]
```

FastAPI adds the charset to the content type. Blank separator lines are skipped by the `startswith` filter, and
each `data:` line is parsed back into a dict. A plain sync generator works too: FastAPI runs it in a thread.
