# Streaming: tokens as they arrive, in a terminal and through FastAPI

## 5-minute revision card

**Key rules**

- Streaming sends the reply **as it's generated**, in small events, instead of one response at the end. The
  total time is about the same; the **time to first token** (TTFT) is much shorter, so it *feels* fast.
- Both main APIs stream with **Server-Sent Events** (SSE): lines of `event:` and `data:` over one HTTP response.
- The SDKs hide the parsing. Anthropic: `with client.messages.stream(...) as s: for text in s.text_stream`.
  OpenAI: `client.responses.create(..., stream=True)` and keep `response.output_text.delta` events.
- The **final** events carry the stop reason and usage. Read them, or use the SDK's final-message helper.
- Errors can happen **mid-stream**, after the HTTP status was already 200. Send them to your client as an event.

**3 gotchas**

- Forgetting `flush()`, so the terminal (or a proxy) buffers everything and shows it at the end anyway.
- Treating a stream that just stopped as complete. Check the final event's stop reason.
- Streaming structured JSON straight into a parser. Partial JSON isn't valid until the end; collect, then validate.

**3 interview one-liners**

- *Why stream?* Users see progress within a second instead of waiting for the whole answer, and long replies don't hit request timeouts.
- *What is TTFT?* Time from sending the request to the first output token; the main latency number for chat.
- *How do you stream from your API to a browser?* A streaming response (SSE) that forwards each chunk, with an end marker and in-band error events.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Without streaming, the model is a **letter**: you wait, then get the whole thing. With streaming, it's a
**phone call**: you hear each word as it's said. The conversation takes as long either way, but nobody stares
at a blank screen. Your server becomes a relay: it listens to the model's call and repeats each word to the
browser straight away.

## The events, in both styles

| Moment | Anthropic Messages events | OpenAI Responses events |
|---|---|---|
| Start | `message_start` | `response.created` |
| Text arrives | `content_block_delta` with a `text_delta` | `response.output_text.delta` |
| Block or item ends | `content_block_stop` | `response.output_item.done` |
| Stop reason and usage | `message_delta`, then `message_stop` | `response.completed` (or `response.incomplete`) |
| Failure | an `error` event | an `error` event, or `response.failed` |

```python
# Not run in this course's checks: needs your own key. llm.py uses exactly these calls,
# checked against the installed SDKs with a fake streaming server.
import anthropic
from openai import OpenAI

claude = anthropic.Anthropic()
with claude.messages.stream(model="claude-haiku-5-5", max_tokens=300, output_config={"effort": "low"},
                            messages=[{"role": "user", "content": "Say hello."}]) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
    final = stream.get_final_message()          # stop_reason and usage, after the last event
print("\n", final.stop_reason, final.usage.output_tokens)

oai = OpenAI()
for event in oai.responses.create(model="gpt-6-luna", max_output_tokens=300, reasoning={"effort": "low"},
                                  store=False, input="Say hello.", stream=True):
    if event.type == "response.output_text.delta":
        print(event.delta, end="", flush=True)
    elif event.type == "response.completed":
        print("\n", event.response.status, event.response.usage.output_tokens)
```

Reasoning models may spend a few seconds thinking before the first **text** event. Low effort keeps that short.

## Worked example: a terminal stream and a streaming endpoint

`stream.py` does both: `stream_to` prints chunks as they arrive, and a FastAPI endpoint forwards them to a
browser as SSE. You built SSE endpoints in module B; the new part is the source of the chunks.

```python
# stream.py: show tokens as they arrive, in a terminal and through a FastAPI endpoint.
import json

from fastapi import Depends, FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from llm import make_client


def stream_to(out, chunks) -> str:
    """Write chunks as they arrive and return the whole text."""
    parts = []
    for chunk in chunks:
        out.write(chunk)
        out.flush()                      # without this, the terminal may wait and show it all at once
        parts.append(chunk)
    out.write("\n")
    return "".join(parts)


def sse(chunks):
    """Turn text chunks into Server-Sent Events. An error mid-stream becomes an event, not a broken connection."""
    try:
        for chunk in chunks:
            yield f"data: {json.dumps({'delta': chunk})}\n\n"
    except Exception as err:                       # the status code was already sent, so tell the client in-band
        yield f"event: error\ndata: {json.dumps({'error': type(err).__name__})}\n\n"
        return
    yield "data: [DONE]\n\n"


app = FastAPI()


class Ask(BaseModel):
    question: str


def get_client():
    return make_client()


@app.post("/ask/stream")
def ask_stream(body: Ask, client=Depends(get_client)):
    chunks = client.stream([{"role": "user", "content": body.question}], max_tokens=300)
    return StreamingResponse(sse(chunks), media_type="text/event-stream")


if __name__ == "__main__":
    import sys
    question = " ".join(sys.argv[1:]) or "Explain streaming in two sentences."
    stream_to(sys.stdout, make_client().stream([{"role": "user", "content": question}], max_tokens=300))
```

Three details matter:

- **The client comes from a dependency** (`Depends(get_client)`), so tests swap in the fake with
  `app.dependency_overrides`.
- **An end marker** (`[DONE]`) lets the browser tell "finished" from "connection dropped".
- **Errors become events.** Once streaming starts, the 200 status is already sent; you can't change it to a 500.

```python
# test_stream.py
import io
import json

from fastapi.testclient import TestClient

from llm import FakeLLM
from stream import app, get_client, sse, stream_to


def test_stream_to_prints_as_it_goes():
    out = io.StringIO()
    assert stream_to(out, iter(["Hel", "lo"])) == "Hello"
    assert out.getvalue() == "Hello\n"


def test_sse_format():
    events = list(sse(iter(["a", "b"])))
    assert events == ['data: {"delta": "a"}\n\n', 'data: {"delta": "b"}\n\n', "data: [DONE]\n\n"]


def test_error_mid_stream_becomes_an_event():
    def broken():
        yield "partial "
        raise TimeoutError("upstream stalled")
    events = list(sse(broken()))
    assert events[0] == 'data: {"delta": "partial "}\n\n'
    assert events[-1].startswith("event: error") and "TimeoutError" in events[-1]


def test_endpoint_streams_from_the_fake():
    app.dependency_overrides[get_client] = lambda: FakeLLM(["streamed reply here"])
    try:
        with TestClient(app) as http:
            r = http.post("/ask/stream", json={"question": "hi"})
    finally:
        app.dependency_overrides.clear()
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/event-stream")
    lines = [l for l in r.text.split("\n") if l.startswith("data: ")]
    assert lines[-1] == "data: [DONE]"
    text = "".join(json.loads(l[6:])["delta"] for l in lines[:-1])
    assert text.strip() == "streamed reply here"
```

In the browser, `EventSource` only does GET requests, so for a POST endpoint like this one you read the stream
with `fetch()` and a reader, then split on blank lines. You can build that front end later, when your project needs one.

## Common mistakes

- Doing slow work (database writes, logging calls to other services) inside the streaming loop, which delays every chunk.
- Not handling the client disconnecting: the model keeps generating (and billing) after nobody is listening. Stop reading when the client goes away.
- Calling `json.loads` on each chunk of a streamed JSON reply.
- Assuming every event is text. Tool calls and reasoning stream too; filter by event type.
- Measuring only total time. Track TTFT separately; it's what users feel.

## Interview questions

**1. Does streaming make the model faster?**
No. Total generation time is about the same. It cuts the time until the user sees something, and avoids
timeouts on long replies.

**2. How does SSE work?**
One long HTTP response with `Content-Type: text/event-stream`. The server writes blocks of `event:` and
`data:` lines separated by a blank line; the client reads them as they arrive.

**3. How do you report an error that happens halfway through a stream?**
Send an error event in the stream (and stop), because the HTTP status has already gone. The client shows what
it got plus the error.

**4. How would you test a streaming endpoint?**
Override the model dependency with a fake that yields known chunks (and one that raises), call the endpoint
with a test client, and check the events in order, including the end marker.

**5. How do you get usage numbers when streaming?**
From the final events (`message_delta` on Anthropic, `response.completed` on OpenAI) or the SDK helper that
assembles the final message.

## Predict the output

```python
import json

def sse(chunks):
    for c in chunks:
        yield f"data: {json.dumps({'d': c})}\n\n"
    yield "data: [DONE]\n\n"

events = list(sse(["Hi", " there"]))
print(len(events))
print(events[1].strip())
print("".join(json.loads(e[6:])["d"] for e in events[:-1]))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
data: {"d": " there"}
Hi there
```

Two chunks plus the end marker make 3 events. `e[6:]` removes `data: ` (6 characters) before parsing, and the
chunks join back into the full text.
