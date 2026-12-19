# Tracing: see what every request really did

## 5-minute revision card

**Key rules**

- A **trace** is the story of one request. It's made of **spans**: named pieces of work with a start, a duration and details.
- Trace every model call: model, tokens, time, reason for stopping, prompt version, error type.
- Wrap the client, not each call. Then no call is forgotten and the app code stays the same.
- **Prompts and replies are personal data.** Store them only if you decided to, with redaction, access rules and an end date.
- OpenTelemetry is the open standard. Your code stays the same when you change the tool that shows the traces.

**3 gotchas**

- Logging the full prompt "for now". It stays for years, and everybody on the team can read it.
- An error message can contain user text too. Log the error's type.
- In a server, send spans in the background, and flush them when the program ends, or the last ones are lost.

**3 interview one-liners**

- *Log, metric or trace?* A log is one event, a metric is a number over time, a trace connects all the steps of one request.
- *What do you record for a model call?* Model, tokens in and out, duration, stop reason, prompt version, user or tenant id, and whether it failed.
- *Why OpenTelemetry?* One standard for all services, with no lock-in to one vendor's tool.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **parcel with a tracking number**. "It's late" tells you nothing. The tracking page shows: collected at 9:02, sorted at 9:40, then six hours
in one depot. Now you know where to look. The number is the trace id, and each line is a span.

You wrote a small logbook for your agent in the notes-agent project. This is the standard version of it, and it works for a whole company.

## What can go wrong, and which detail shows it

| Complaint | Look at |
|---|---|
| "It's slow" | the durations: the model, the search, or your own code? |
| "The bill doubled" | tokens for each call, number of calls for each request |
| "The answer stops in the middle" | the stop reason: `max_tokens` |
| "It got worse on Tuesday" | prompt version and model for each request |
| "It fails for one customer" | user id, error type |

## The tracer

```python
# tracing.py: one span for every model call, with OpenTelemetry. The app's code doesn't change.
import json
import os
from pathlib import Path

from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor, SpanExporter, SpanExportResult
from opentelemetry.trace import SpanKind, Status, StatusCode

tracer = trace.get_tracer("prod-lab")


def setup_tracing(exporter: SpanExporter) -> TracerProvider:
    """Call this once, when the app starts. In a server, use BatchSpanProcessor: it sends in the background."""
    provider = TracerProvider()
    provider.add_span_processor(SimpleSpanProcessor(exporter))
    trace.set_tracer_provider(provider)
    return provider


class JsonLinesExporter(SpanExporter):
    """Writes every finished span as one line of JSON."""

    def __init__(self, path: str | Path):
        self.path = Path(path)

    def export(self, spans):
        with self.path.open("a", encoding="utf-8") as f:
            for s in spans:
                f.write(json.dumps({
                    "trace": f"{s.context.trace_id:032x}", "span": f"{s.context.span_id:016x}",
                    "parent": f"{s.parent.span_id:016x}" if s.parent else None, "name": s.name,
                    "start": s.start_time, "ms": round((s.end_time - s.start_time) / 1e6, 1),
                    "status": s.status.status_code.name, "attributes": dict(s.attributes)}) + "\n")
        return SpanExportResult.SUCCESS


class TracedLLM:
    """Wraps any client. The names starting with gen_ai follow OpenTelemetry's conventions for AI calls."""

    def __init__(self, inner, provider: str, capture_text: bool | None = None):
        self.inner, self.provider = inner, provider
        if capture_text is None:
            capture_text = os.environ.get("TRACE_TEXT") == "1"       # off unless you ask: prompts hold personal data
        self.capture_text = capture_text

    def complete(self, messages, **kwargs):
        model = getattr(self.inner, "model", "unknown")
        with tracer.start_as_current_span(f"chat {model}", kind=SpanKind.CLIENT, record_exception=False,
                                          set_status_on_exception=False) as span:
            span.set_attributes({"gen_ai.operation.name": "chat", "gen_ai.provider.name": self.provider,
                                 "gen_ai.request.model": model, "gen_ai.request.max_tokens": kwargs.get("max_tokens", 300)})
            try:
                reply = self.inner.complete(messages, **kwargs)
            except Exception as error:
                span.set_attribute("error.type", type(error).__name__)          # the type only: messages can hold user text
                span.set_status(Status(StatusCode.ERROR))
                raise
            span.set_attributes({"gen_ai.response.model": reply.model, "gen_ai.response.finish_reasons": [reply.stop_reason],
                                 "gen_ai.usage.input_tokens": reply.usage.input_tokens,
                                 "gen_ai.usage.output_tokens": reply.usage.output_tokens})
            if self.capture_text:
                span.set_attributes({"app.prompt": messages[-1]["content"], "app.reply": reply.text})
            return reply


def show(path: str | Path) -> str:
    """The spans of a file as indented text, one block for each trace."""
    spans = [json.loads(line) for line in Path(path).read_text(encoding="utf-8").splitlines()]
    children: dict = {}
    for s in sorted(spans, key=lambda s: s["start"]):
        children.setdefault(s["parent"], []).append(s)

    def lines(parent, depth):
        for s in children.get(parent, []):
            a = s["attributes"]
            read, written = a.get("gen_ai.usage.input_tokens"), a.get("gen_ai.usage.output_tokens")
            tokens = f"  {read}+{written} tokens" if read is not None else ""
            error = f"  ERROR {a.get('error.type', '')}" if s["status"] == "ERROR" else ""
            yield f"{'  ' * depth}{s['name']}  {s['ms']} ms{tokens}{error}"
            yield from lines(s["span"], depth + 1)
    return "\n".join(lines(None, 0))
```

- **`start_as_current_span`** makes a span and remembers it as "the current one". Spans started inside it become its children, with no id passed around.
- **`TracedLLM` wraps any client**, like `RequestCap` did. It has the same `complete`, so the rest of the app doesn't notice.
- **The attribute names** starting with `gen_ai.` come from OpenTelemetry's conventions for AI calls, so tools understand them. These conventions are
  still developing (they recently moved to their own repository), so keep the names in this one file. Your own names start with `app.`.
- **No text by default.** `TRACE_TEXT=1` turns it on, for your own machine and made-up questions.
- **Only the type of an error** is stored. OpenTelemetry would save the whole message and the stack by default, so that's switched off here.

`SimpleSpanProcessor` writes each span at once. That's good for scripts and tests. In a web app use `BatchSpanProcessor`. It collects spans and sends them from a
background thread, so the user doesn't wait for your logging. Call `provider.shutdown()` at the end, so the last batch isn't lost.

## One request, several spans

```python
# ask.py: one traced question. The outer span is the request, and the spans inside are its steps.
import sys

from checks import CHECKS
from fake_model import support_brain
from llm import FakeLLM
from support import answer
from tracing import JsonLinesExporter, TracedLLM, setup_tracing, show, tracer


def handle(client, message: str, user_id: str):
    with tracer.start_as_current_span("support.request") as span:
        span.set_attributes({"app.user": user_id, "app.prompt_version": "v1", "app.message_chars": len(message)})
        result = answer(client, message)
        with tracer.start_as_current_span("support.checks") as checks:
            problem = CHECKS[-1]({}, result)                    # the length check needs no expected answer
            checks.set_attribute("app.problem", problem or "none")
        span.set_attribute("app.category", result.category)
        return result


if __name__ == "__main__":
    setup_tracing(JsonLinesExporter("traces.jsonl"))
    client = TracedLLM(FakeLLM(support_brain), provider="fake")
    print(handle(client, " ".join(sys.argv[1:]) or "When are you open?", user_id="u-17").reply)
    print(show("traces.jsonl"))
```

```text
$ python ask.py "When are you open?"
We're open Monday to Saturday, 9:00 to 18:00.
support.request  6.5 ms
  chat fake-model  0.1 ms  96+20 tokens
  support.checks  0.1 ms
```

(Your times will differ, and with the fake they mean nothing.) Read it from the outside in: the request took so long, and inside it the model call took so long.
With a real model, the `chat` line is usually nearly all of it.

```python
# test_tracing.py: spans kept in memory, so nothing is written or sent
import pytest
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

from ask import handle
from fake_model import support_brain
from llm import FakeLLM
from tracing import JsonLinesExporter, TracedLLM, setup_tracing, show, tracer

MEMORY = InMemorySpanExporter()
PROVIDER = setup_tracing(MEMORY)                    # OpenTelemetry lets you set it once for each process


@pytest.fixture(autouse=True)
def clean():
    MEMORY.clear()


def spans():
    return {s.name: s for s in MEMORY.get_finished_spans()}


def test_one_request_is_one_trace():
    handle(TracedLLM(FakeLLM(support_brain), "fake"), "When are you open?", "u-17")
    s = spans()
    assert set(s) == {"support.request", "chat fake-model", "support.checks"}
    assert len({x.context.trace_id for x in s.values()}) == 1
    assert s["chat fake-model"].parent.span_id == s["support.request"].context.span_id


def test_a_model_call_records_tokens_and_the_reason_it_stopped():
    handle(TracedLLM(FakeLLM(support_brain), "fake"), "When are you open?", "u-17")
    a = spans()["chat fake-model"].attributes
    assert a["gen_ai.usage.input_tokens"] > 50 and a["gen_ai.response.finish_reasons"] == ("end",)


def test_no_text_is_stored_unless_you_ask():
    handle(TracedLLM(FakeLLM(support_brain), "fake"), "I'm Ana, when are you open?", "u-17")
    assert "Ana" not in "".join(s.to_json() for s in MEMORY.get_finished_spans())
    MEMORY.clear()
    handle(TracedLLM(FakeLLM(support_brain), "fake", capture_text=True), "I'm Ana, when are you open?", "u-17")
    assert "Ana" in spans()["chat fake-model"].attributes["app.prompt"]


def test_a_failed_call_is_marked_and_still_raises():
    with pytest.raises(TimeoutError):
        TracedLLM(FakeLLM([TimeoutError("Ana's message")]), "fake").complete([{"role": "user", "content": "Hi"}])
    span = spans()["chat fake-model"]
    assert span.status.status_code.name == "ERROR" and span.attributes["error.type"] == "TimeoutError"
    assert "Ana" not in span.to_json()


def test_the_file_shows_the_tree(tmp_path):
    file = tmp_path / "t.jsonl"
    with tracer.start_as_current_span("outer"):
        with tracer.start_as_current_span("inner"):
            pass
    JsonLinesExporter(file).export(MEMORY.get_finished_spans())
    lines = show(file).splitlines()
    assert lines[0].startswith("outer") and lines[1].startswith("  inner")
```

`InMemorySpanExporter` keeps the spans in a list. `test_no_text_is_stored_unless_you_ask` is the important one: it protects your users from a
later "small change" in the tracer.

## Text: the hard decision

To fix a bad answer you want to read it. To protect people you don't want to keep it. Options, from safest to riskiest:

1. Never store text. Use the metadata, and ask the user for an example.
2. Store it only after a thumbs down, with the user's agreement.
3. Store a small sample, redacted (next lesson), readable for a few people, deleted after 30 days.
4. Store everything. Hard to defend, and in many places you need a legal reason.

Write down which one you chose. "We didn't know it was in the logs" is a common start of a bad story.

## From one trace to a dashboard

One trace explains one request. To see that something is wrong, you need numbers over time, grouped by prompt version and feature:

- share of requests with an error, and with each stop reason
- **p50 and p95** time (the average hides the slow ones)
- tokens and dollars for each request, not only the total
- share of replies stopped by a guardrail, and share of thumbs down

Set an alert on the few that hurt users. Link each alert to example traces, so whoever gets it can start reading at once.

## Tools that show traces

With OpenTelemetry you only change the exporter, and the spans go somewhere else. Two kinds of tool are common: general ones (Grafana, Jaeger and others), and ones
made for AI apps.

**Langfuse** is open source and made for LLM apps. You can host it yourself or use its cloud. It shows the prompt and reply of each step, the cost, scores from evals, and prompt
versions. Its Python SDK is built on OpenTelemetry:

```python
# Not run in this course's checks: needs the langfuse package and an account (or your own server).
# Reads LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY and LANGFUSE_BASE_URL from the environment.
from langfuse import get_client, observe


@observe()                              # makes a span with the arguments and the result, so it does store text
def handle(question: str) -> str:
    return "We're open Monday to Saturday."


handle("When are you open?")
get_client().flush()                    # a short script must send the last spans before it ends
```

Notice the comment: the decorator records inputs and outputs. Check what your tool stores, and where in the world, before real users appear.

## Common mistakes

- Logs without a shared id. You can't put the steps of one request together again.
- Tracing only the successful path. The failed calls are the ones you need.
- Putting the user's message in the span's **name**. Names should be few and fixed; details go in attributes.
- No prompt version in the trace. Then "it got worse on Tuesday" has no answer.

## Interview questions

**1. What's the difference between logs, metrics and traces?**
A log is a single event. A metric is a number over time, good for alerts. A trace connects all steps of one request with their durations, good for finding the cause.

**2. What would you record for each LLM call?**
Model, prompt version, tokens in and out, duration, stop reason, error type, feature and user id. Text only if we decided to, with redaction and a deletion date.

**3. How do you add tracing without changing every call?**
I wrap the client in a class with the same interface that opens a span around each call. Nested spans find their parent through the current context.

**4. A user says the assistant was slow yesterday at 3 pm. What do you do?**
I find the trace by user and time and look at the longest span. Then I check whether it's one case or the p95 for everybody, grouped by model and prompt version.

**5. What are the privacy risks of tracing?**
Prompts contain personal data, and traces are read by many people and kept for long. I store metadata by default, redact text, limit access and delete after a fixed time.

## Predict the output

```python
import math

times = [120, 130, 110, 140, 125, 115, 135, 128, 122, 4000]
print(round(sum(times) / len(times)))
ordered = sorted(times)
for p in (0.50, 0.95):
    print(f"p{int(p * 100)}", ordered[math.ceil(p * len(times)) - 1])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
512
p50 125
p95 4000
```

One slow request pulls the average to 512 ms, a time that nobody had. The p50 says that a normal request takes 125 ms, and the p95 says that some people wait four
seconds. Those two numbers together tell the truth.
