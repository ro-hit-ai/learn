# Async patterns: timeouts, cancellation, TaskGroup, limits and backoff

## 5-minute revision card

**Key rules**

- `async with asyncio.timeout(5):` cancels the block after 5 s and raises `TimeoutError`.
- `task.cancel()` asks a task to stop: a `CancelledError` is raised inside it at its next `await`.
- `async with asyncio.TaskGroup() as tg:` runs tasks together; if one fails, the others are cancelled and the errors come out as an `ExceptionGroup`.
- `sem = asyncio.Semaphore(5)` + `async with sem:` lets at most 5 coroutines into a block at once.
- Retries wait longer each time: `base * 2 ** attempt`, plus a little random jitter.

**3 gotchas**

- Catching `CancelledError` (or a bare `except BaseException`) and carrying on breaks cancellation and timeouts. Clean up, then re-raise.
- `gather` without `return_exceptions=True` raises the first error but **doesn't cancel** the others; TaskGroup does.
- Creating the `Semaphore` outside the running loop in old code. Create it inside `async def main()`.

**3 interview one-liners**

- *Why limit concurrency?* APIs have rate limits; 500 simultaneous calls get you 429 errors or a ban.
- *What is exponential backoff?* Waiting 1, 2, 4, 8... seconds between retries, so a struggling service gets room to recover.
- *Why jitter?* So thousands of clients don't all retry at the same instant.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

Back to the async chef. **Timeouts** are a kitchen timer: if the sauce isn't ready in 5 minutes, give up on it.
**Cancellation** is telling a cook to stop mid-recipe: they should turn off the stove (clean up) and leave, not
ignore you. A **TaskGroup** is a table of dishes for one order: if one dish burns, the whole order is redone, so
the others are stopped. A **Semaphore** is a kitchen with only 3 stoves: the fourth pan waits until a stove is free.
**Backoff** is waiting a little longer each time the supplier says "come back later".

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `AbortController` + `signal` | `task.cancel()` / `asyncio.timeout()` |
| `Promise.race([p, timeout(5000)])` | `async with asyncio.timeout(5):` |
| `Promise.all` (fails fast, others keep running) | `TaskGroup` (fails fast **and** cancels the rest) |
| `Promise.allSettled` | `gather(..., return_exceptions=True)` |
| `p-limit` package | `asyncio.Semaphore(n)` (built in) |

## Timeouts

```python
import asyncio

async def slow_model():
    await asyncio.sleep(10)
    return "finally"

async def main():
    try:
        async with asyncio.timeout(0.5):
            print(await slow_model())
    except TimeoutError:
        print("gave up after 0.5 s")

asyncio.run(main())
```

`asyncio.wait_for(coro, timeout=0.5)` does the same for a single awaitable. Every network call in production code
needs a timeout; the default "wait forever" is how programs hang.

## Cancellation

```python
async def worker():
    try:
        while True:
            await asyncio.sleep(0.1)
    except asyncio.CancelledError:
        print("cleaning up")
        raise                      # re-raise: the cancellation must continue

async def main():
    task = asyncio.create_task(worker())
    await asyncio.sleep(0.25)
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        print("worker stopped")
```

Timeouts are built on cancellation. If your code swallows `CancelledError`, timeouts around it stop working.

## TaskGroup: all or nothing

```python
async def step(name, delay, fail=False):
    await asyncio.sleep(delay)
    if fail:
        raise ValueError(f"{name} failed")
    return name

async def main():
    try:
        async with asyncio.TaskGroup() as tg:
            a = tg.create_task(step("embed", 0.1))
            b = tg.create_task(step("search", 0.05, fail=True))
        print(a.result(), b.result())
    except* ValueError as group:
        print("errors:", [str(e) for e in group.exceptions])

asyncio.run(main())
```

When `search` fails, `embed` is cancelled and the block raises an `ExceptionGroup`. `except*` catches the
`ValueError`s inside it. Use a TaskGroup when the tasks belong together (a request that needs all parts); use
`gather(..., return_exceptions=True)` when each task stands alone and you want every result or error.

## Limiting concurrency with a Semaphore

```python
async def call_api(n, sem):
    async with sem:                 # at most 3 inside at once
        await asyncio.sleep(0.1)
        return n

async def main():
    sem = asyncio.Semaphore(3)
    results = await asyncio.gather(*(call_api(n, sem) for n in range(10)))
    print(results)                  # about 0.4 s: 10 calls, 3 at a time

asyncio.run(main())
```

This is the pattern for embedding 10,000 chunks with an API that allows 5 requests at a time.

## Retry with exponential backoff and jitter

```python
import random

async def with_retries(make_call, attempts=4, base=0.5):
    for attempt in range(attempts):
        try:
            return await make_call()
        except (TimeoutError, ConnectionError):
            if attempt == attempts - 1:
                raise
            delay = base * 2 ** attempt               # 0.5, 1, 2 ...
            await asyncio.sleep(delay + random.uniform(0, delay / 2))
```

Note `make_call` is a **function that creates** a fresh coroutine each time; a coroutine object can only be
awaited once.

## Worked example: a polite batch embedder

```python
import asyncio
import random

async def fake_embed(text):
    await asyncio.sleep(0.05)
    if random.random() < 0.2:
        raise ConnectionError("flaky network")
    return [len(text), text.count(" ")]

async def embed_one(text, sem):
    async with sem:
        for attempt in range(3):
            try:
                async with asyncio.timeout(1):
                    return await fake_embed(text)
            except (ConnectionError, TimeoutError):
                await asyncio.sleep(0.01 * 2 ** attempt)
        return None                              # give up on this one, keep the batch going

async def main():
    texts = [f"chunk number {n}" for n in range(20)]
    sem = asyncio.Semaphore(4)
    vectors = await asyncio.gather(*(embed_one(t, sem) for t in texts))
    print(sum(v is not None for v in vectors), "of", len(texts), "embedded")

asyncio.run(main())
```

Three layers, each with one job: the semaphore protects the API, the timeout protects you from hangs, and the
retry loop handles flaky failures. A failed chunk returns `None` so the batch finishes; you'd log it and retry later.

## Common mistakes

- No timeout on network calls.
- `except Exception` around an `await` in a loop that should be cancellable is fine, but `except BaseException` or `except asyncio.CancelledError: pass` is not.
- Retrying by awaiting the same coroutine object twice: `RuntimeError: cannot reuse already awaited coroutine`.
- Unbounded `gather` over thousands of items. Add a Semaphore.
- Retrying immediately in a tight loop. Back off.

## Interview questions

**1. How do you add a timeout to an async call?**
`async with asyncio.timeout(seconds):` around the await (or `asyncio.wait_for`). On expiry the inner work is cancelled and `TimeoutError` is raised.

**2. What should a coroutine do when it's cancelled?**
Clean up (close connections, release locks) in `except CancelledError` or `finally`, then let the error propagate.

**3. TaskGroup vs gather?**
TaskGroup cancels the remaining tasks when one fails and raises an ExceptionGroup; gather raises the first error and leaves the others running unless you cancel them, or collects errors with `return_exceptions=True`.

**4. How do you stay under an API's concurrency limit?**
Wrap each call in `async with semaphore:` where the semaphore's value is the limit, and add retries with backoff for 429 responses.

**5. Describe exponential backoff with jitter.**
After the n-th failure, wait `base * 2**n` plus a random amount. Waits grow quickly and clients spread out instead of retrying together.

## Predict the output

```python
import asyncio

async def slow(n):
    await asyncio.sleep(n)
    return n

async def main():
    results = await asyncio.gather(slow(0.01), asyncio.sleep(0, result="x"), return_exceptions=True)
    print(results)
    try:
        async with asyncio.timeout(0.05):
            await slow(1)
        print("finished")
    except TimeoutError:
        print("timeout")
    print("after")

asyncio.run(main())
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[0.01, 'x']
timeout
after
```

`asyncio.sleep` can return a value through `result=`. The second block is cancelled after 0.05 s, so
"finished" never prints; the `TimeoutError` is caught and the program carries on.
