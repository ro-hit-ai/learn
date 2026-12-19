# Limits and fallbacks: stay up when it's busy or broken

## 5-minute revision card

**Key rules**

- There are two kinds of limit: **theirs** (the provider's requests and tokens per minute) and **yours** (fair shares for your users).
- Limit how many calls run **at the same time**. The rest wait in a **short** queue. When it's full, say no at once.
- Answer **429** when this user sent too much, **503** when you're overloaded. Add `Retry-After`.
- A **circuit breaker** stops calling a provider that keeps failing, and tries again after a rest.
- A fallback model is a different product. Run your evals on it **before** you need it.

**3 gotchas**

- A queue without a limit. People wait four minutes for an answer they no longer want, and you still pay for it.
- Retries on top of retries: the SDK 3 times, your code 3 times, the browser 3 times makes 27 calls.
- Sending a *bad request* to the fallback. It's your bug, and it fails there too.

**3 interview one-liners**

- *What's backpressure?* Telling the sender to slow down (or no) instead of taking more work than you can finish.
- *What are the three states of a circuit breaker?* Closed (normal), open (no calls), half-open (one call tries).
- *Why a token bucket?* It allows a short burst and still keeps the average rate.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **small restaurant**. Five tables, and a bench for a few people who wait. When the bench is full, the host says "come back in an hour" at the door. That's kinder than letting forty people stand in the rain. One guest can't book all the tables. And when the oven
breaks, you serve the cold menu, and you don't try the oven again for each order.

The "Rate limiting" lesson compares the algorithms. Here you build the parts an LLM app needs.

## What's special about model calls

- They take **seconds**, not milliseconds. So few requests fill your server.
- They cost money, also when the user has gone.
- The provider limits requests **and tokens** per minute. One long document can use up what a hundred short questions need.
- The limit is for your whole account. Your nightly job and your chat share it. Give the job its own, smaller limit.

You already have retries with backoff (`reliable.py` from "Errors, rate limits, retries and fallbacks"). Retries are for a short hiccup. This lesson is for when the hiccup lasts.

## The four parts

```python
# limits.py: fair shares for users, a short queue, and a plan B when a provider is down.
import asyncio
import time

from reliable import RETRYABLE


class TooMany(Exception):
    """Say no politely. `retry_after` is in seconds, for the Retry-After header."""

    def __init__(self, reason: str, retry_after: float):
        super().__init__(reason)
        self.reason, self.retry_after = reason, retry_after


def is_temporary(error: Exception) -> bool:
    """Could the same request work later, or somewhere else? Both SDKs put the HTTP status on their errors."""
    return (isinstance(error, RETRYABLE) or getattr(error, "status_code", 0) in {408, 429, 500, 502, 503, 504, 529}
            or type(error).__name__ in {"APIConnectionError", "APITimeoutError"})


class UserQuota:
    """A token bucket for each user: `burst` requests at once, then `per_minute` on average."""

    def __init__(self, per_minute: float = 10, burst: int = 5, clock=time.monotonic):
        self.rate, self.burst, self.clock = per_minute / 60, burst, clock
        self.buckets: dict[str, tuple[float, float]] = {}           # user -> (requests left, when we last looked)

    def take(self, user: str) -> None:
        now = self.clock()
        left, seen = self.buckets.get(user, (self.burst, now))
        left = min(self.burst, left + (now - seen) * self.rate)     # refilled while the user was away
        if left < 1:
            self.buckets[user] = (left, now)
            raise TooMany("user quota", round((1 - left) / self.rate, 1))
        self.buckets[user] = (left - 1, now)


class Gate:
    """At most `running` calls at the same time, and at most `waiting` in the queue. Everybody else hears no at once."""

    def __init__(self, running: int = 5, waiting: int = 20, max_wait: float = 10):
        self.slots, self.waiting, self.max_wait = asyncio.Semaphore(running), waiting, max_wait
        self.queue = 0

    async def run(self, work):
        """`work` is an async function without arguments."""
        if self.slots.locked() and self.queue >= self.waiting:
            raise TooMany("queue full", self.max_wait)
        self.queue += 1
        try:
            await asyncio.wait_for(self.slots.acquire(), self.max_wait)
        except TimeoutError:
            raise TooMany("waited too long", self.max_wait) from None
        finally:
            self.queue -= 1
        try:
            return await work()
        finally:
            self.slots.release()


class Breaker:
    """After `failures` errors in a row, stop calling for `rest` seconds. Then let one call try."""

    def __init__(self, failures: int = 3, rest: float = 30, clock=time.monotonic):
        self.limit, self.rest, self.clock = failures, rest, clock
        self.failures, self.open_until = 0, 0.0

    def allows(self) -> bool:
        if self.failures < self.limit:
            return True
        if self.clock() < self.open_until:
            return False
        self.open_until = self.clock() + self.rest                  # this caller tries; the others keep waiting
        return True

    def record(self, ok: bool) -> None:
        self.failures = 0 if ok else self.failures + 1
        if self.failures >= self.limit:
            self.open_until = self.clock() + self.rest


class FallbackLLM:
    """Tries the clients in order and skips the ones whose breaker is open."""

    def __init__(self, *clients, breaker=Breaker):
        self.routes = [(c, breaker()) for c in clients]
        self.model = clients[0].model

    def complete(self, messages, **kwargs):
        last: Exception | None = None
        for client, breaker in self.routes:
            if not breaker.allows():
                continue
            try:
                reply = client.complete(messages, **kwargs)
            except Exception as error:
                if not is_temporary(error):         # a bad request is our bug, and plan B would fail too
                    raise
                breaker.record(False)
                last = error
                continue
            breaker.record(True)
            return reply
        raise TooMany("provider down", 30) from last
```

**`UserQuota`** is a token bucket. Each user has a bucket with 5 requests, and it refills slowly. A normal person with two quick questions never notices it. After a day away the bucket is full, not overfull. It keeps its numbers in memory, so it works for **one** server. With several, keep
the buckets in Redis.

**`Gate`** has three numbers:

- `running`: calls at the same time. Start low, for example 5, and raise it while you watch for 429 from the provider.
- `waiting`: how many may queue. A useful guess: with 5 running and 4 seconds for each call, 20 people in the queue wait up to 16 seconds. Is that all right for your users?
- `max_wait`: nobody waits longer than this.

`finally` gives the slot back after a crash too. Without it, each error would make the restaurant one table smaller, until nobody gets in.

**`Breaker`** counts errors in a row. After 3 it's open: no calls for 30 seconds. Your users get the fallback at once and don't wait for a timeout each time, and the provider gets a rest. Then one call tries. If it works, everything is normal again.

**`FallbackLLM`** goes through the clients in order. `is_temporary` decides: a 429, a 5xx or a timeout goes to the next client. A 400 is raised, because your request is wrong. Both real SDKs put `status_code` on their errors, so this works without importing them.

```python
# test_limits.py: no real waiting, except a few hundredths of a second in the queue tests
import asyncio

import pytest

from limits import Breaker, FallbackLLM, Gate, TooMany, UserQuota, is_temporary
from llm import FakeLLM
from reliable import TransientError

HI = [{"role": "user", "content": "Hi"}]


class Clock:
    now = 0.0

    def __call__(self):
        return self.now


def test_a_user_gets_a_burst_and_then_a_steady_rate():
    clock = Clock()
    quota = UserQuota(per_minute=6, burst=3, clock=clock)
    for _ in range(3):
        quota.take("ana")
    with pytest.raises(TooMany) as no:
        quota.take("ana")
    assert no.value.retry_after == 10
    quota.take("ben")                               # one busy user doesn't block the others
    clock.now += 10
    quota.take("ana")


def test_being_away_for_a_day_does_not_save_up_requests():
    clock = Clock()
    quota = UserQuota(per_minute=6, burst=3, clock=clock)
    quota.take("ana")
    clock.now += 86_400
    for _ in range(3):
        quota.take("ana")
    with pytest.raises(TooMany):
        quota.take("ana")


def crowd(people, **settings):
    """Sends `people` requests at once. Returns the results and the most that ran at the same time."""
    async def scene():
        gate, running, most = Gate(**settings), 0, 0

        async def work():
            nonlocal running, most
            running += 1
            most = max(most, running)
            await asyncio.sleep(0.02)
            running -= 1
            return "ok"
        return await asyncio.gather(*(gate.run(work) for _ in range(people)), return_exceptions=True), most
    return asyncio.run(scene())


def test_the_gate_limits_what_runs_and_what_waits():
    results, most = crowd(10, running=2, waiting=3)
    assert most == 2 and results.count("ok") == 5
    assert [r.reason for r in results if r != "ok"] == ["queue full"] * 5


def test_nobody_waits_for_ever():
    results, _ = crowd(3, running=1, waiting=5, max_wait=0.01)
    assert results.count("ok") == 1 and results[1].reason == "waited too long"


def test_a_crash_gives_the_slot_back():
    async def scene():
        gate = Gate(running=1)

        async def bad():
            raise ValueError("boom")

        async def good():
            return "ok"
        with pytest.raises(ValueError):
            await gate.run(bad)
        return await gate.run(good)
    assert asyncio.run(scene()) == "ok"


def test_plan_b_answers_and_the_broken_provider_gets_a_rest():
    clock = Clock()
    first, second = FakeLLM([TransientError("529")], model="first"), FakeLLM(["hello"], model="second")
    client = FallbackLLM(first, second, breaker=lambda: Breaker(failures=2, rest=30, clock=clock))
    assert [client.complete(HI).model for _ in range(5)] == ["second"] * 5
    assert len(first.requests) == 2                 # after two failures it isn't called any more
    clock.now += 31
    first.replies = ["back again"]
    assert client.complete(HI).model == "first" and client.complete(HI).model == "first"


def test_our_own_mistakes_do_not_go_to_plan_b():
    second = FakeLLM(["hello"])
    with pytest.raises(ValueError):
        FallbackLLM(FakeLLM([ValueError("bad request")]), second).complete(HI)
    assert second.requests == []


def test_when_everything_is_down_we_say_so():
    client = FallbackLLM(FakeLLM([TransientError("529")]), FakeLLM([TimeoutError("slow")]))
    with pytest.raises(TooMany) as no:
        client.complete(HI)
    assert no.value.reason == "provider down" and isinstance(no.value.__cause__, TimeoutError)


def test_errors_from_the_real_sdks_are_recognised_by_their_status():
    class RateLimitError(Exception):                # has the same attribute as the errors of both SDKs
        status_code = 429
    assert is_temporary(RateLimitError()) and is_temporary(TimeoutError())
    RateLimitError.status_code = 400
    assert not is_temporary(RateLimitError()) and not is_temporary(KeyError())
```

The clock is a parameter, so a test can "wait" 30 seconds in no time.

## Choosing a plan B

| Plan B | Good | Think about |
|---|---|---|
| a smaller model, same provider | same API, quick to set up | often down at the same time |
| another provider | really independent | different answers, another contract for personal data |
| a local model (Ollama) | no network | quality and speed of your own computer |
| no model: search results, an FAQ, a form | always works | say clearly what's missing |

**Test plan B with your golden set**, with the same `evals.py`. The prompt was tuned for the first model, so the second may need its own version. And log which model answered: `reply.model` is in your traces.

Sometimes the best fallback is honesty: "The assistant is busy. Leave your question and we'll answer today." For a chat about bikes that's better than a bad answer.

With real clients it looks like this:

```python
# Not run in this course's checks: needs two keys.
from limits import FallbackLLM
from llm import AnthropicClient, OpenAIClient

client = FallbackLLM(AnthropicClient("claude-haiku-5-5"), OpenAIClient("gpt-6-luna"))
```

Both SDKs already retry by themselves (twice by default). Choose one place for retries, and turn the others off.

## When waiting is fine: a job queue

A user who uploads 200 pages doesn't need to keep the page open. Save a job, answer **202** with an id, let a worker do it, and tell the user when it's ready. Then a busy hour only means a longer queue, and a restart loses nothing. You need this for anything that takes
more than about 30 seconds. The job must be safe to run twice (the same idea as idempotent tools in Module E), because workers crash in the middle.

## Put together: what happens to one request

1. `UserQuota`: too many from this user? 429.
2. `BudgetedLLM`: no money left today? 429.
3. `Gate`: no slot and no place in the queue? 503.
4. `ExactCache`: known? Done.
5. `FallbackLLM` with its breakers: the first provider that's up.
6. Nothing works? 503 with a friendly text.

In the Docker lesson you'll see all of it in one small app.

## Common mistakes

- Limits only at the provider. One busy user makes the app slow for everybody.
- Answering 500 for everything. The browser can't know whether trying again makes sense.
- A fallback that nobody ever tried. Switch the first provider off in a test environment once a month.
- A breaker that counts user errors. Ten people with a too-long message shouldn't switch off your provider.
- Changing model in the middle of an agent run. Reasoning and tool calls in the history may not fit the other provider. Start the run again instead.

## Interview questions

**1. Your app gets ten times the normal traffic. What happens?**
The gate keeps the number of running calls steady, a short queue takes a small wave, and everybody else gets a quick 503 with `Retry-After`. Users over their own quota get 429. Nothing falls over, and the cost stays limited.

**2. When do you use retry, circuit breaker and fallback?**
Retry for a short error. The breaker when errors keep coming, so we stop wasting time. The fallback gives the user an answer in the meantime.

**3. Which errors don't go to the fallback?**
Errors that are ours: a bad request, a wrong key, a too-long prompt. They'd fail there too, and the fallback would hide a bug.

**4. How do you rate limit across several servers?**
With a shared store such as Redis, where reading and updating the bucket is one atomic step. I decide in advance what happens when the store is down.

**5. Why not just put everything in a queue?**
In a chat, an answer after two minutes is worthless and still costs money. So the queue is short with a maximum wait. Long jobs get a real job queue and a status page.

## Predict the output

```python
left, rate, burst = 3.0, 0.1, 3.0        # a bucket: 0.1 requests refilled each second
last = 0
for now in (0, 1, 2, 3, 13):
    left = min(burst, left + (now - last) * rate)
    last = now
    ok = left >= 1
    if ok:
        left -= 1
    print(now, ok, round(left, 1))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 True 2.0
1 True 1.1
2 True 0.2
3 False 0.3
13 True 0.3
```

Three quick requests use the burst. The fourth finds 0.3 in the bucket, which isn't enough. Ten seconds later one more request has been refilled.
