# Mini project: your first LLM call

## 5-minute revision card

**Key rules**

- The script works **with no key and no cost** first: `LLM_PROVIDER` defaults to `fake`.
- A real call needs three things: the provider's SDK, a key (or sign-in) from the **environment**, and a cheap
  model with a low **output limit**.
- Keys never go in code, in a file Git tracks, or in your terminal output. `.env` is in `.gitignore` before it exists.
- Every real call counts against a **request cap**, so a bug can't run up a bill.
- Check **why** the reply ended: finished, or cut off by the token limit.

**3 gotchas**

- Making the real provider the default "because it's more fun". Then tests and demos cost money and fail without a key.
- Printing the client or the settings to debug, and the key appears in the output.
- Expecting identical answers every run from a real model. The fake is exact; real models vary.

**3 interview one-liners**

- *How did you keep your API key safe?* It's read from an environment variable by the SDK; `.env` is git-ignored and I checked it with `git check-ignore`.
- *How did you test code that calls an LLM?* The real calls sit behind one function; tests use the fake path and monkeypatch, so they need no network.
- *How did you control cost?* A small model, a 300-token output cap, low reasoning effort and a cap on requests per run.

---

**Track:** AI Engineer · **Guided projects**.

## Mental model

This project is a **light switch with three wires**. The switch is one environment variable, `LLM_PROVIDER`.
Flip it to `fake` (the default) and the light comes on for free. Flip it to `anthropic`, `openai` or `ollama` and
the same script calls a real model. The rest of the code never changes. You'll grow this idea into a proper
client interface in the LLM fundamentals module (days 26 to 34).

## Before you start

You need the module B skills: virtual environments, environment variables and settings (day 15), and pytest.
You don't need a key: the whole project can be finished with the fake.

If you want a real answer, choose **one**:

| Option | Cost | Download | What you need |
|---|---|---|---|
| Fake (default) | Free | Nothing | Nothing |
| Your own Claude key or sign-in | About $0.0002 per question with `claude-haiku-5-5` | The `anthropic` SDK, about 40 MB installed | A Claude Console account (`ant auth login`) or an `ANTHROPIC_API_KEY` |
| Your own OpenAI key | About $0.0002 per question with `gpt-6-luna` | The `openai` SDK, about 35 MB installed | An `OPENAI_API_KEY` |
| A local model with Ollama | Free (your computer does the work) | The Ollama app, plus `qwen3:0.6b`, 523 MB | Ollama running, and the `openai` SDK |

**Cost warning.** Prices were checked in December 2026 and change often; read the provider's pricing page first.
If your account has free credits or a free tier, use those. Set a monthly spending limit in the provider's
console before you add a key. This script caps each answer at 300 tokens and each run at 5 real requests.

## Checkpoints

1. The project folder has a Git repository and a `.gitignore` that ignores `.env`, checked with `git check-ignore -v .env`.
2. `first_call.py` answers with the fake, with no packages installed beyond pytest.
3. `test_first_call.py` passes: fake default, unknown provider, request cap, cut-off warning.
4. Optional: one real answer from a provider you chose, with its token counts printed.
5. `git status` shows no `.env` and no key anywhere in the files you commit.

## Worked example: the whole script

```python
# first_call.py: ask one question. Fake by default; your own key or a local model if you choose.
import os
import sys
from dataclasses import dataclass

MAX_TOKENS = 300                                        # caps the reply, and so the cost
MAX_REQUESTS = int(os.environ.get("LLM_MAX_REQUESTS", "5"))
_requests = 0


@dataclass
class Answer:
    text: str
    model: str
    input_tokens: int
    output_tokens: int
    finished: bool                                      # False if max_tokens cut it off


def _count_request():
    global _requests
    if _requests >= MAX_REQUESTS:
        raise RuntimeError(f"request cap reached ({MAX_REQUESTS}); set LLM_MAX_REQUESTS to allow more")
    _requests += 1


def ask_fake(question: str) -> Answer:
    text = f"(fake) You asked {len(question.split())} words. A real model would answer here."
    return Answer(text, "fake", len(question) // 4 + 1, len(text) // 4 + 1, True)


def ask_anthropic(question: str) -> Answer:
    import anthropic                                    # pip install anthropic
    client = anthropic.Anthropic()                      # key from ANTHROPIC_API_KEY or `ant auth login`, never from code
    r = client.messages.create(
        model=os.environ.get("LLM_MODEL", "claude-haiku-5-5"), max_tokens=MAX_TOKENS,
        output_config={"effort": "low"},
        system="Answer in at most three sentences.",
        messages=[{"role": "user", "content": question}],
    )
    text = "".join(b.text for b in r.content if b.type == "text")
    return Answer(text, r.model, r.usage.input_tokens, r.usage.output_tokens, r.stop_reason != "max_tokens")


def ask_openai_style(question: str, base_url: str | None = None, api_key: str | None = None,
                     model: str = "gpt-6-luna") -> Answer:
    import openai                                       # pip install openai
    client = openai.OpenAI(base_url=base_url, api_key=api_key)   # api_key None: read OPENAI_API_KEY
    r = client.responses.create(
        model=os.environ.get("LLM_MODEL", model), max_output_tokens=MAX_TOKENS,
        reasoning={"effort": "low"}, store=False,
        instructions="Answer in at most three sentences.",
        input=question,
    )
    return Answer(r.output_text, r.model, r.usage.input_tokens, r.usage.output_tokens, r.status == "completed")


def ask(question: str) -> Answer:
    provider = os.environ.get("LLM_PROVIDER", "fake")
    if provider == "fake":
        return ask_fake(question)
    _count_request()                                    # only real calls count against the cap
    if provider == "anthropic":
        return ask_anthropic(question)
    if provider == "openai":
        return ask_openai_style(question)
    if provider == "ollama":
        return ask_openai_style(question, "http://localhost:11434/v1/", "ollama", "qwen3:0.6b")
    raise ValueError(f"unknown LLM_PROVIDER {provider!r}: use fake, anthropic, openai or ollama")


def main(argv: list[str]) -> int:
    question = " ".join(argv) or "What is a token, in one sentence?"
    a = ask(question)
    print(a.text)
    print(f"[{a.model}: {a.input_tokens} tokens in, {a.output_tokens} out]")
    if not a.finished:
        print("Warning: the answer was cut off by the token limit.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
```

Things to notice:

- The SDKs are **imported inside the functions**, so the fake path works without installing them.
- `anthropic.Anthropic()` and `openai.OpenAI()` read the key from the environment themselves. Your code never
  touches it, so it can't print or log it.
- Ollama uses the OpenAI style with a different `base_url` and a placeholder key (`"ollama"`): one function serves both.
- `finished` uses each provider's own signal: `stop_reason` for Claude, `status` for the OpenAI style.

And the tests, which never call a real model:

```python
# test_first_call.py
import pytest

import first_call


def test_fake_is_the_default(monkeypatch, capsys):
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    assert first_call.main(["What", "is", "a", "token?"]) == 0
    out = capsys.readouterr().out
    assert "(fake) You asked 4 words" in out
    assert "[fake:" in out


def test_unknown_provider_is_a_clear_error(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "gemini-ultra")
    monkeypatch.setattr(first_call, "_requests", 0)
    with pytest.raises(ValueError, match="unknown LLM_PROVIDER"):
        first_call.ask("hi")


def test_request_cap_stops_real_calls(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "anthropic")
    monkeypatch.setattr(first_call, "_requests", first_call.MAX_REQUESTS)
    monkeypatch.setattr(first_call, "ask_anthropic", lambda q: pytest.fail("should not be called"))
    with pytest.raises(RuntimeError, match="request cap"):
        first_call.ask("hi")


def test_cut_off_answer_warns(monkeypatch, capsys):
    monkeypatch.setattr(first_call, "ask", lambda q: first_call.Answer("partial", "m", 5, 300, False))
    first_call.main([])
    assert "cut off" in capsys.readouterr().err
```

## Your own features

Choose and build **three** of your own. Write each one's test first. Some ideas, if you want a starting point:
a `--provider` command-line option that overrides the environment variable; printing the estimated cost of each
real answer from a price table; asking several questions from a text file (still under the cap); saving each
question and answer, without the key, to a JSON log with the date. Describe your three in your README.

## Common mistakes

- Committing a `.env`, or a test file with a pasted key. Run `git status` and read it before every commit.
- Catching every exception around the real call and printing "error". Let the SDK's error message through, minus any secrets.
- Leaving the request cap at a huge number "for now".
- Using a big, expensive model for a one-line question. The small models are more than enough here.
- Forgetting that reasoning tokens use up `max_tokens`. If a real answer comes back empty or cut off, the model used its budget thinking.

## Interview questions

**1. Walk me through your first LLM call.**
A script reads `LLM_PROVIDER`; by default it returns a fake answer. For a real provider it creates the official
SDK client (which reads the key from the environment), sends one message with a system instruction and a
300-token cap, then prints the text, the token counts and whether the answer finished.

**2. Why import the SDK inside the function?**
So the default (fake) path and the tests work without installing any provider packages, and only the provider
you actually use is needed.

**3. How would you add another provider?**
Write one more function that returns the same `Answer` type and add a branch for its name. Nothing else changes,
and the tests for the fake path still cover the rest.

**4. What did you do to avoid leaking the key?**
Read it only through the SDK from the environment, git-ignore `.env` before creating it, never print the
client or settings, and check `git status` before committing.

**5. How do you know an answer wasn't cut off?**
Check the stop signal: Claude's `stop_reason` is `max_tokens` when the limit cut it off; OpenAI's response
`status` is `incomplete`. The script prints a warning in that case.

## Predict the output

```python
import os

os.environ.pop("LLM_PROVIDER", None)
print(os.environ.get("LLM_PROVIDER", "fake"))
os.environ["LLM_PROVIDER"] = "ollama"
print(os.environ.get("LLM_PROVIDER", "fake"))
print(int(os.environ.get("LLM_MAX_REQUESTS", "5")) + 1)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
fake
ollama
6
```

A missing variable gives the default. Environment variables are always strings, so the cap is converted with
`int` before it's used as a number.
