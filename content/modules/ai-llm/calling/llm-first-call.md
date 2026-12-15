# Calling an LLM API: one interface, a fake and two provider styles

## 5-minute revision card

**Key rules**

- Every LLM API takes the same ingredients: a **model** name, **instructions** (system prompt), the
  **messages** so far, and an **output limit**. Every reply gives back **text** (or other content), a **stop
  reason** and **token usage**.
- Two request styles matter today. **Anthropic Messages**: `client.messages.create(model, max_tokens, system,
  messages)`, reply in `content` blocks. **OpenAI Responses**: `client.responses.create(model,
  max_output_tokens, instructions, input)`, reply in `output` items with an `output_text` shortcut. Ollama runs
  local models behind the OpenAI style.
- Wrap providers behind **one small interface** in your code. Tests use a **fake** client: free, offline, exact.
- Keys come from **environment variables** or a sign-in (`ant auth login`), never from code. `.env` goes in `.gitignore` **before** it exists.
- Every real call has a low output limit, a cheap model and a **request cap**.

**3 gotchas**

- Not checking the stop reason. A reply cut off by the output limit looks like a normal (short) answer.
- Copying the older Chat Completions shape (`choices[0].message.content`) into code that uses the Responses API, or the other way round.
- Reasoning tokens count against the output limit. With a tiny limit, a reasoning model can finish with no visible text.

**3 interview one-liners**

- *How do you test code that calls an LLM?* Put the model behind an interface and pass a fake in tests; check the requests your code sends and how it handles each kind of reply.
- *What's in an LLM API response besides the text?* The stop reason, token usage (input, output, cached), the model used and an id.
- *How do you avoid surprise bills?* Output caps, cheap models for simple work, request caps, spending limits in the console, and logging usage.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

An LLM API is a **function over HTTP**: `reply = model(instructions, messages, limits)`. It's stateless, it's
slow (seconds, not milliseconds), it costs money per token, and it can fail. You already know how to call
slow, failing HTTP services from module B. The new parts are the **shape** of the request and reply, and the
habit of treating the model as a dependency you can swap: a fake in tests, a cheap model in development, the
right model in production.

## The same request in two styles

Claude, Anthropic's Messages API (official `anthropic` SDK):

```python
# Not run in this course's checks: needs your own key. The request shape was checked against
# anthropic 2.21.0 with a fake HTTP server.
import anthropic

client = anthropic.Anthropic()          # reads ANTHROPIC_API_KEY, or your `ant auth login` sign-in
response = client.messages.create(
    model="claude-haiku-5-5",
    max_tokens=300,                     # required: the output cap
    output_config={"effort": "low"},    # think briefly: cheaper and faster
    system="Answer in one sentence.",
    messages=[{"role": "user", "content": "What is a token?"}],
)
print(response.stop_reason)             # end_turn, max_tokens, tool_use, refusal, ...
print(response.usage.input_tokens, response.usage.output_tokens)
print("".join(block.text for block in response.content if block.type == "text"))
```

OpenAI's Responses API (official `openai` SDK), the style also used by Ollama:

```python
# Not run in this course's checks: needs your own key, or Ollama running. Shape checked against
# openai 3.69.1 with a fake HTTP server.
from openai import OpenAI

client = OpenAI()                       # reads OPENAI_API_KEY
# Local instead: OpenAI(base_url="http://localhost:11434/v1/", api_key="ollama"), model "qwen3:0.6b"
response = client.responses.create(
    model="gpt-6-luna",
    max_output_tokens=300,
    reasoning={"effort": "low"},
    store=False,                        # don't keep this response on OpenAI's servers
    instructions="Answer in one sentence.",
    input="What is a token?",
)
print(response.status)                  # completed, or incomplete (see incomplete_details.reason)
print(response.usage.input_tokens, response.usage.output_tokens)
print(response.output_text)
```

| Idea | Anthropic Messages | OpenAI Responses |
|---|---|---|
| Instructions | `system=` | `instructions=` (or a developer message in `input`) |
| Conversation | `messages=[{role, content}]` | `input=` a string or a list of items |
| Output cap | `max_tokens` (required) | `max_output_tokens` |
| Reasoning effort | `output_config={"effort": ...}` | `reasoning={"effort": ...}` |
| Text of the reply | join the `text` blocks in `content` | `output_text` |
| Why it stopped | `stop_reason` | `status` and `incomplete_details.reason` |
| Usage | `usage.input_tokens`, `usage.output_tokens` | the same names |

You'll also meet the older **Chat Completions** shape everywhere in tutorials and other providers:
`client.chat.completions.create(model, messages=[{"role": "system", ...}, {"role": "user", ...}])` with the
reply in `choices[0].message.content` and `finish_reason`. Ollama, many hosted open models and most libraries
accept it. The ideas are identical; only the field names move.

## One interface for all of them

Your app shouldn't care which provider answered. The lab project, `llm-lab`, grows over this module. Its core
is `llm.py`: a neutral `Reply`, a `FakeLLM` for tests, a `RequestCap` for real calls, and two adapters that
translate to each provider's style. You'll use the fake almost all the time.

```python
# llm.py: one small interface for every provider, plus a fake for tests.
import json
import os
from dataclasses import dataclass, field
from typing import Callable, Iterator, Protocol


@dataclass
class Usage:
    input_tokens: int = 0
    output_tokens: int = 0


@dataclass
class ToolCall:
    id: str
    name: str
    arguments: dict


@dataclass
class Reply:
    text: str
    model: str
    stop_reason: str                    # "end", "max_tokens", "tool_use" or "refusal"
    usage: Usage = field(default_factory=Usage)
    tool_calls: list[ToolCall] = field(default_factory=list)
    raw: dict | None = None             # the provider's own output, replayed unchanged in the next request


def assistant_message(reply: Reply) -> dict:
    """The message to append to the history after a reply (keeps tool calls and the provider's raw items)."""
    return {"role": "assistant", "content": reply.text, "tool_calls": reply.tool_calls, "raw": reply.raw}


class LLMClient(Protocol):
    def complete(self, messages: list[dict], *, system: str | None = None, max_tokens: int = 300,
                 tools: list[dict] | None = None, schema: dict | None = None) -> Reply: ...

    def stream(self, messages: list[dict], *, system: str | None = None, max_tokens: int = 300) -> Iterator[str]: ...


# ---------------------------------------------------------------- the fake, used by every test

class FakeLLM:
    """Answers from a script and records every request. No network, no key, no cost."""

    def __init__(self, replies: list | Callable | None = None, model: str = "fake-model"):
        self.replies = replies if replies is not None else ["(fake) Hello!"]
        self.model = model
        self.requests: list[dict] = []

    def complete(self, messages, *, system=None, max_tokens=300, tools=None, schema=None):
        request = {"messages": list(messages), "system": system, "max_tokens": max_tokens, "tools": tools, "schema": schema}
        self.requests.append(request)
        if callable(self.replies):
            out = self.replies(request)
        else:
            if not self.replies:
                raise RuntimeError("FakeLLM has no scripted replies left")
            out = self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]
        if isinstance(out, Exception):
            raise out
        if isinstance(out, Reply):
            return out
        if isinstance(out, ToolCall):
            return Reply("", self.model, "tool_use", Usage(10, 5), [out])
        text = str(out)
        return Reply(text, self.model, "end", Usage(_rough_tokens(messages, system), _rough_tokens([{"content": text}])))

    def stream(self, messages, *, system=None, max_tokens=300):
        text = self.complete(messages, system=system, max_tokens=max_tokens).text
        for word in text.split(" "):
            yield word + " "


def _rough_tokens(messages, system=None) -> int:
    chars = len(system or "") + sum(len(str(m.get("content", ""))) for m in messages)
    return max(1, round(chars / 4))


# ---------------------------------------------------------------- a cost guard for real calls

class RequestCap:
    """Wraps any client and refuses to make more than `max_requests` calls."""

    def __init__(self, inner, max_requests: int = 20):
        self.inner, self.max_requests, self.count = inner, max_requests, 0

    def _check(self):
        if self.count >= self.max_requests:
            raise RuntimeError(f"request cap reached ({self.max_requests}); raise LLM_MAX_REQUESTS if you mean it")
        self.count += 1

    def complete(self, messages, **kwargs):
        self._check()
        return self.inner.complete(messages, **kwargs)

    def stream(self, messages, **kwargs):
        self._check()
        return self.inner.stream(messages, **kwargs)


# ---------------------------------------------------------------- real providers (optional)

class AnthropicClient:
    """Claude through the official anthropic SDK. Reads ANTHROPIC_API_KEY from the environment."""

    def __init__(self, model: str = "claude-haiku-5-5", sdk_client=None):
        import anthropic
        self.model = model
        self.sdk = sdk_client or anthropic.Anthropic()

    def _request(self, messages, system, max_tokens, tools=None, schema=None):
        output_config = {"effort": "low"}                       # keep thinking (and cost) small
        if schema:
            output_config["format"] = {"type": "json_schema", "schema": schema}
        req = {"model": self.model, "max_tokens": max_tokens, "messages": _to_anthropic(messages),
               "output_config": output_config}
        if system:
            req["system"] = system
        if tools:
            req["tools"] = [{"name": t["name"], "description": t["description"], "input_schema": t["parameters"]}
                            for t in tools]
        return req

    def complete(self, messages, *, system=None, max_tokens=300, tools=None, schema=None):
        r = self.sdk.messages.create(**self._request(messages, system, max_tokens, tools, schema))
        text = "".join(b.text for b in r.content if b.type == "text")
        calls = [ToolCall(b.id, b.name, dict(b.input)) for b in r.content if b.type == "tool_use"]
        stop = {"end_turn": "end", "stop_sequence": "end", "max_tokens": "max_tokens",
                "tool_use": "tool_use", "refusal": "refusal"}.get(r.stop_reason, r.stop_reason)
        return Reply(text, r.model, stop, Usage(r.usage.input_tokens, r.usage.output_tokens), calls,
                     raw={"provider": "anthropic", "content": [b.to_dict() for b in r.content]})

    def stream(self, messages, *, system=None, max_tokens=300):
        with self.sdk.messages.stream(**self._request(messages, system, max_tokens)) as s:
            yield from s.text_stream


class OpenAIClient:
    """OpenAI's Responses API through the official openai SDK. Also works with Ollama on your machine:
    OpenAIClient("qwen3:0.6b", base_url="http://localhost:11434/v1/", api_key="ollama")."""

    def __init__(self, model: str = "gpt-6-luna", base_url: str | None = None, api_key: str | None = None,
                 sdk_client=None, native_schema: bool = True):
        import openai
        self.model = model
        self.native_schema = native_schema      # Ollama's /v1/responses has no text.format: ask in the prompt instead
        self.sdk = sdk_client or openai.OpenAI(base_url=base_url, api_key=api_key)   # None: read OPENAI_API_KEY

    def _request(self, messages, system, max_tokens, tools=None, schema=None):
        req = {"model": self.model, "input": _to_openai(messages), "max_output_tokens": max_tokens,
               "reasoning": {"effort": "low"}, "store": False}
        if schema and not self.native_schema:
            system = (system or "") + "\n\nReply with only JSON that matches this JSON schema:\n" + json.dumps(schema)
        if system:
            req["instructions"] = system.strip()
        if tools:
            req["tools"] = [{"type": "function", "name": t["name"], "description": t["description"],
                             "parameters": t["parameters"]} for t in tools]
        if schema and self.native_schema:
            req["text"] = {"format": {"type": "json_schema", "name": "reply", "schema": schema, "strict": True}}
        return req

    def complete(self, messages, *, system=None, max_tokens=300, tools=None, schema=None):
        r = self.sdk.responses.create(**self._request(messages, system, max_tokens, tools, schema))
        calls = [ToolCall(i.call_id, i.name, json.loads(i.arguments)) for i in r.output if i.type == "function_call"]
        if calls:
            stop = "tool_use"
        elif r.status == "incomplete":
            stop = "max_tokens" if getattr(r.incomplete_details, "reason", "") == "max_output_tokens" else "refusal"
        else:
            stop = "end"
        usage = Usage(r.usage.input_tokens, r.usage.output_tokens) if r.usage else Usage()
        return Reply(r.output_text, r.model, stop, usage, calls,
                     raw={"provider": "openai", "items": [i.to_dict() for i in r.output]})

    def stream(self, messages, *, system=None, max_tokens=300):
        for event in self.sdk.responses.create(**self._request(messages, system, max_tokens), stream=True):
            if event.type == "response.output_text.delta":
                yield event.delta


def _to_anthropic(messages):
    """Our neutral messages -> Anthropic: tool calls are tool_use blocks, results are tool_result blocks."""
    out = []
    for m in messages:
        if m["role"] == "tool":
            block = {"type": "tool_result", "tool_use_id": m["tool_call_id"], "content": m["content"]}
            if m.get("is_error"):
                block["is_error"] = True                  # tells Claude the tool failed
            if out and out[-1]["role"] == "user" and isinstance(out[-1]["content"], list):
                out[-1]["content"].append(block)          # all results of one turn go in one user message
            else:
                out.append({"role": "user", "content": [block]})
        elif m["role"] == "assistant" and (m.get("raw") or {}).get("provider") == "anthropic":
            out.append({"role": "assistant", "content": m["raw"]["content"]})   # thinking + tool_use, unchanged
        elif m["role"] == "assistant" and m.get("tool_calls"):
            blocks = [{"type": "text", "text": m["content"]}] if m.get("content") else []
            blocks += [{"type": "tool_use", "id": c.id, "name": c.name, "input": c.arguments} for c in m["tool_calls"]]
            out.append({"role": "assistant", "content": blocks})
        else:
            out.append({"role": m["role"], "content": m["content"]})
    return out


def _to_openai(messages):
    """Our neutral messages -> Responses API input items."""
    out = []
    for m in messages:
        if m["role"] == "tool":
            out.append({"type": "function_call_output", "call_id": m["tool_call_id"], "output": m["content"]})
        elif m["role"] == "assistant" and (m.get("raw") or {}).get("provider") == "openai":
            out += m["raw"]["items"]                     # reasoning + function_call items, unchanged
        elif m["role"] == "assistant" and m.get("tool_calls"):
            if m.get("content"):
                out.append({"role": "assistant", "content": m["content"]})
            out += [{"type": "function_call", "call_id": c.id, "name": c.name, "arguments": json.dumps(c.arguments)}
                    for c in m["tool_calls"]]
        else:
            out.append({"role": m["role"], "content": m["content"]})
    return out


# ---------------------------------------------------------------- choose a client from the environment

def make_client() -> LLMClient:
    """LLM_PROVIDER = fake (default) | anthropic | openai | ollama. Real providers are wrapped in a request cap."""
    provider = os.environ.get("LLM_PROVIDER", "fake")
    cap = int(os.environ.get("LLM_MAX_REQUESTS", "20"))
    if provider == "fake":
        return FakeLLM()
    if provider == "anthropic":
        client = AnthropicClient(os.environ.get("LLM_MODEL", "claude-haiku-5-5"))
    elif provider == "openai":
        client = OpenAIClient(os.environ.get("LLM_MODEL", "gpt-6-luna"))
    elif provider == "ollama":
        client = OpenAIClient(os.environ.get("LLM_MODEL", "qwen3:0.6b"),
                              base_url="http://localhost:11434/v1/", api_key="ollama", native_schema=False)
    else:
        raise ValueError(f"unknown LLM_PROVIDER {provider!r}: use fake, anthropic, openai or ollama")
    return RequestCap(client, cap)
```

You don't need to understand the tool and schema parts yet; lessons 6 and 7 explain them. For now notice:

- **`FakeLLM`** returns scripted replies and records every request in `fake.requests`, so tests can check what your code sent. A scripted exception lets you test error handling.
- **`RequestCap`** refuses the 21st real call in a run. A bug in a loop costs you cents, not dollars.
- **`make_client()`** picks the provider from `LLM_PROVIDER`. The default is the fake, so nothing costs money by accident.
- Both adapters use `effort: "low"` and a 300-token output cap by default.

## Worked example: a command-line question

```python
# ask.py: ask one question from the command line.
import sys

from llm import make_client

# Dollars per million tokens (input, output), checked December 2026. Prices change: check the provider's page.
PRICES = {
    "claude-haiku-5-5": (0.10, 0.50),
    "gpt-6-luna": (0.10, 0.50),
}


def cost(reply) -> float:
    p_in, p_out = PRICES.get(reply.model, (0.0, 0.0))     # unknown or local models count as free
    return (reply.usage.input_tokens * p_in + reply.usage.output_tokens * p_out) / 1_000_000


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    question = " ".join(args) or "Explain what a token is in one sentence."
    client = make_client()
    reply = client.complete([{"role": "user", "content": question}],
                            system="Answer in at most three sentences.", max_tokens=300)
    print(reply.text)
    print(f"[{reply.model} | {reply.usage.input_tokens} in, {reply.usage.output_tokens} out "
          f"| about ${cost(reply):.6f} | stop: {reply.stop_reason}]")
    if reply.stop_reason == "max_tokens":
        print("Warning: the reply was cut off by max_tokens.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
```

And its tests, which never touch the network:

```python
# test_llm.py
import pytest

from ask import main
from llm import FakeLLM, RequestCap, make_client

Q = [{"role": "user", "content": "Capital of France?"}]


def test_fake_answers_and_records():
    fake = FakeLLM(["Paris"])
    reply = fake.complete(Q, system="Be brief.")
    assert (reply.text, reply.stop_reason) == ("Paris", "end")
    assert fake.requests[0]["system"] == "Be brief."
    assert fake.requests[0]["messages"] == Q


def test_fake_follows_a_script():
    fake = FakeLLM(["first", "second"])
    assert [fake.complete(Q).text for _ in range(3)] == ["first", "second", "second"]


def test_request_cap_stops_runaway_loops():
    capped = RequestCap(FakeLLM(), max_requests=2)
    capped.complete(Q)
    capped.complete(Q)
    with pytest.raises(RuntimeError, match="request cap"):
        capped.complete(Q)


def test_default_provider_is_the_fake(monkeypatch):
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    assert isinstance(make_client(), FakeLLM)


def test_unknown_provider(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "nope")
    with pytest.raises(ValueError, match="unknown LLM_PROVIDER"):
        make_client()


def test_ask_prints_the_reply(monkeypatch, capsys):
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    assert main(["hi"]) == 0
    out = capsys.readouterr().out
    assert "(fake) Hello!" in out and "fake-model" in out and "stop: end" in out
```

## Keys and cost

**Cost warning.** Real calls cost money (or free-tier quota). The lab uses the cheapest current models (`claude-haiku-5-5` and `gpt-6-luna`, both about $0.10 per million input tokens and $0.50 per million output tokens in December 2026), a 300-token output cap and a cap of 20 requests per run, so a whole lab is well under one US cent. Check the provider's pricing page, and set a monthly spending limit in its console before you add a key.

**Keys.** Never type a key into code, a lesson file, a commit or a chat. Set it in your terminal for this session only, or sign in with `ant auth login` for Claude. A key typed in a terminal can end up in your shell history; signing in avoids that. If a key is ever pushed to Git, revoke it at the provider straight away.

If you keep a key in a `.env` file (with `pydantic-settings`, as in module B), add `.env` to `.gitignore`
**first**, then check it with `git check-ignore -v .env`. It should print the `.gitignore` line that matches.

## Common mistakes

- Creating a client with the key in the code "just for a quick test". That test gets committed.
- Reading only `.text` and ignoring `stop_reason`, so truncated answers reach users.
- Making tests call the real API. They become slow, flaky and expensive, and fail without a key.
- Sending `temperature` to a model that rejects it (lesson 3). Read the model's docs first.
- Leaving `max_tokens` very low on a reasoning model, then getting an empty answer: the budget went on thinking.

## Interview questions

**1. How would you structure code that talks to several LLM providers?**
A small interface (complete, stream) with one adapter per provider, a neutral message and reply type, and the
choice made from configuration. Business code depends only on the interface.

**2. What does a good fake LLM do?**
Returns scripted replies (text, tool calls, errors, cut-off replies), records every request, and needs no
network. Tests can then check both what the code sends and how it reacts.

**3. Where do API keys live?**
In environment variables or a secret manager, loaded through settings. Never in code, logs or Git; `.env` is
git-ignored and only an example file is committed.

**4. What do you check on every reply?**
The stop reason (finished, cut off, tool call, refusal), the usage for cost tracking, and, for structured
outputs, that the content validates.

**5. Responses API versus Chat Completions?**
Both generate text. Responses uses typed input and output items (messages, reasoning, tool calls) and an
`output_text` helper; Chat Completions uses a list of role messages and `choices`. Concepts carry over; field
names differ.

## Predict the output

```python
class Fake:
    def __init__(self, replies):
        self.replies, self.requests = replies, []

    def complete(self, messages):
        self.requests.append(messages)
        return self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]

f = Fake(["one", "two"])
print([f.complete([{"n": i}]) for i in range(3)])
print(len(f.requests), f.requests[-1])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['one', 'two', 'two']
3 [{'n': 2}]
```

The script pops replies until one is left, then repeats the last one. Every request is recorded, so a test can
check the third request too.
