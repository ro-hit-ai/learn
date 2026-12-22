# Errors, rate limits, retries and fallbacks

## 5-minute revision card

**Key rules**

- **Retry**: 429 rate limited, 500/502/503 server errors, 529 overloaded (Anthropic), timeouts and dropped
  connections. **Don't retry**: 400 bad request, 401/403 key or permission, 404 wrong model name, 413 too large.
  Fix those.
- Retry with **exponential backoff and jitter**: wait about 0.5 s, 1 s, 2 s... times a random factor, so many
  clients don't retry at the same moment. If the response has a `retry-after` header, wait at least that long.
- Both official SDKs already retry (2 times by default, `max_retries=`) and have a timeout (`timeout=`). Set a
  timeout that suits your app; the default allows very long requests.
- **Rate limits** are per minute: requests, input tokens and output tokens. Response headers tell you how much is left.
- After retries, **fall back**: a different model or provider, a cached answer, or a clear "try again" message.

**3 gotchas**

- Retrying everything, including 400s, so a bug becomes three failed paid calls and a slower error.
- Stacking retries: your loop × the SDK's retries × a proxy's retries = 27 attempts.
- Retrying a request that had side effects (a tool sent an email) without making it idempotent.

**3 interview one-liners**

- *Which errors do you retry?* Transient ones: 429, 5xx, overloaded, timeouts and connection errors. Not client errors.
- *Why jitter?* So clients that failed together don't retry together and cause the next spike.
- *What's a fallback model?* A second model (often smaller or from another provider) used when the first keeps failing.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Calling an LLM API is like **calling a busy restaurant to book**. A busy tone (429, overloaded) means "call back
in a bit": wait, and wait longer each time, not exactly 60 seconds like everyone else. "We don't have that
dish" (400, 404) won't change if you call again. After a few tries you **book somewhere else** (fallback) or
tell your guests the plan changed.

## The errors you'll see

| Status | Meaning | Action |
|---|---|---|
| 400 | Bad request: wrong parameter, invalid schema, too many tokens for the model | Fix the code |
| 401 / 403 | Missing or wrong key, or no permission | Fix configuration |
| 404 | Wrong model name or endpoint | Fix configuration |
| 413 | Request too large | Send less |
| 429 | Rate limited (or out of quota) | Back off and retry; if it's quota, stop |
| 500 / 502 / 503 | Provider problem | Retry |
| 529 | Overloaded (Anthropic) | Retry, or fall back |
| Timeout / connection error | Network or a very slow reply | Retry, maybe with streaming |

Both SDKs raise **typed exceptions** with the same names: `RateLimitError`, `InternalServerError`,
`APIConnectionError` (and its subclass `APITimeoutError`), `BadRequestError`, `AuthenticationError`, and the
parent `APIStatusError` with a `.status_code`. The Anthropic SDK adds `OverloadedError` for 529.

```python
# Not run in this course's checks: needs both SDKs installed. The class names were checked in
# anthropic 2.21.0 and openai 3.69.1.
import anthropic
import openai

RETRYABLE = (
    anthropic.RateLimitError, anthropic.InternalServerError, anthropic.APIConnectionError,
    openai.RateLimitError, openai.InternalServerError, openai.APIConnectionError,
)

claude = anthropic.Anthropic(max_retries=2, timeout=30.0)    # the SDK retries transient errors itself
oai = openai.OpenAI(max_retries=2, timeout=30.0)
```

## Backoff with jitter

```python
import random

def delays(attempts, base=0.5, cap=8.0, rng=random.Random(1)):
    return [round(min(cap, base * 2 ** n) * (0.5 + rng.random()), 2) for n in range(attempts)]

print(delays(5))     # roughly 0.5, 1, 2, 4, 8 seconds, each scaled by a random factor between 0.5 and 1.5
```

Keep the total small for user-facing requests (a few seconds), larger for background jobs. Cap the number of
attempts, and decide **one** place that retries: either the SDK or your code, not both at full strength.

## Worked example: retries and a fallback model

The lab's `reliable.py` works with any client from `llm.py`. `TransientError` stands in for the SDK errors, so
the tests run without either SDK:

```python
# reliable.py: retries with backoff and jitter for errors worth retrying, then a fallback model.
import random
import time


class TransientError(Exception):
    """Stands in for rate limits (429), overloaded (529) and 5xx errors and timeouts."""


RETRYABLE = (TransientError, TimeoutError, ConnectionError)


def with_retries(call, attempts: int = 3, base: float = 0.5, sleep=time.sleep, rand=random.random):
    for attempt in range(attempts):
        try:
            return call()
        except RETRYABLE:
            if attempt == attempts - 1:
                raise
            sleep(base * 2 ** attempt * (0.5 + rand()))     # exponential backoff with jitter


def complete_with_fallback(primary, fallback, messages, **kwargs):
    """Try the primary client (with retries); if it keeps failing, use the fallback once."""
    try:
        return with_retries(lambda: primary.complete(messages, **kwargs))
    except RETRYABLE:
        return fallback.complete(messages, **kwargs)
```

```python
# test_reliable.py
import pytest

from llm import FakeLLM
from reliable import TransientError, complete_with_fallback, with_retries

Q = [{"role": "user", "content": "hi"}]


def test_retries_then_succeeds_and_waits_longer_each_time():
    waits = []
    fake = FakeLLM([TransientError("429"), TransientError("529"), "ok"])
    reply = with_retries(lambda: fake.complete(Q), sleep=waits.append, rand=lambda: 0.5)
    assert reply.text == "ok"
    assert waits == [0.5, 1.0]


def test_does_not_retry_a_bad_request():
    fake = FakeLLM([ValueError("400 bad request"), "never reached"])
    with pytest.raises(ValueError):
        with_retries(lambda: fake.complete(Q), sleep=lambda s: None)
    assert len(fake.requests) == 1


def test_falls_back_after_the_primary_keeps_failing(monkeypatch):
    monkeypatch.setattr("time.sleep", lambda s: None)
    primary = FakeLLM([TransientError("overloaded")])
    backup = FakeLLM(["from the backup"], model="small-model")
    reply = complete_with_fallback(primary, backup, Q)
    assert (reply.text, reply.model) == ("from the backup", "small-model")
    assert len(primary.requests) == 3
```

`sleep` and `rand` are parameters so tests run instantly and are repeatable. That's a useful habit for any code
that waits or uses randomness.

## Rate limits and quotas

- Limits are counted per minute (and sometimes per day): **requests**, **input tokens** and **output tokens**.
  A few huge requests can hit the token limit long before the request limit.
- Responses carry headers with your remaining allowance (for example `anthropic-ratelimit-requests-remaining`
  or `x-ratelimit-remaining-tokens`). Log them when you're close.
- A 429 can also mean **no credit left**. Retrying won't help; your app should say so clearly.
- For bursts, put a queue in front and limit how many calls run at once (`asyncio.Semaphore` from module B).

## Fallbacks and graceful failure

- A **fallback model** should be tested like the main one: its prompts and structured outputs may need small changes.
- Some failures should give a **degraded answer** instead: "The assistant is busy; here are the help articles that match your search."
- Make tool actions **idempotent** (a request id, "only book once") before you retry anything with side effects.
- Count failures. If a provider fails repeatedly, stop calling it for a minute (a *circuit breaker*) instead of adding load.

## When this goes wrong in production: the retry storm

> **Invented example.** The company and all numbers are made up. The technical cause is real.

**What happened.** Every night a job summarises 300 documents. One night the provider is overloaded for four minutes. In the
morning, the job has failed, and the customer chat was down for an hour, long after the provider had recovered.

**The first idea, and why it was wrong.** "We need a higher rate limit." But on a normal night the job makes 300 calls. So where did
all the others come from?

**The cause.** Three people had each added retries, at three levels, and each of them was right on their own:

```python
tries = {"SDK (1 + 2 retries)": 3, "our own loop": 3, "job queue": 5}
calls = 1
for n in tries.values():
    calls *= n
print(calls, "calls for one document,", calls * 300, "for the job")
# 45 calls for one document, 13500 for the job
```

The storm used up the limit per minute, and the chat shares that limit. A second API key wouldn't have helped: providers usually
count per organisation or project, not per key.

**The fix**

1. Retries at **one** level. The SDK gets `max_retries=0`, and the queue puts a failed document back for later instead of trying at once.
2. The job may only run a few calls at the same time, so there's always room for the chat.
3. After several failures in a row, the job pauses for some minutes (a circuit breaker).

**What would have shown it earlier?** A test with a fake client that always fails, and one assertion: the number of calls for one
document is at most 3. It must run through **all** the levels, not only your own function.

**Your turn.** Count the levels in your last project. How many calls does one failing request make, in the worst case?

## Common mistakes

- No timeout, so one stuck request holds a worker for ten minutes.
- Logging the whole request on error, including the user's private text, or the API key in a header.
- Catching `Exception` and retrying, which hides real bugs.
- Retrying instantly in a tight loop.
- Treating a cut-off reply (`max_tokens`) as an error to retry with the same settings. It needs a bigger limit or a shorter task.

## Interview questions

**1. How do you make LLM calls reliable?**
Timeouts, a few retries with backoff and jitter for transient errors only, a fallback model or degraded
response, idempotent side effects, and monitoring of error rates and latency.

**2. Explain exponential backoff with jitter.**
Each retry waits roughly twice as long as the last, multiplied by a random factor, up to a cap. The growth gives
the service time to recover; the randomness spreads retries out.

**3. How do you handle rate limits at scale?**
Track the limits from headers, queue requests, limit concurrency, spread load over time or batch, cache
repeated work, and request higher limits when needed.

**4. Why can retries be dangerous?**
They multiply load during an outage and can repeat side effects. Retry only safe, transient failures, a small
number of times, from one layer.

**5. How would you test retry logic?**
A fake client that raises a scripted sequence of errors, with sleep and randomness injected, then assert the
number of attempts, the waits and the final result or exception.

## Predict the output

```python
calls = []

def flaky():
    calls.append(1)
    if len(calls) < 3:
        raise TimeoutError("slow")
    return "ok"

def retry(fn, attempts):
    for n in range(attempts):
        try:
            return fn()
        except TimeoutError:
            if n == attempts - 1:
                return "gave up"

print(retry(flaky, 2), len(calls))
calls.clear()
print(retry(flaky, 5), len(calls))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
gave up 2
ok 3
```

With 2 attempts, both calls time out. With 5, the third call succeeds and the loop stops there, so only 3 calls
are made.
