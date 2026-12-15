# asyncio basics: async, await, the event loop and gather

## 5-minute revision card

**Key rules**

- `async def f():` defines a **coroutine function**. Calling `f()` returns a coroutine object and runs **nothing** yet.
- `await something` pauses this coroutine until `something` finishes, and lets other work run meanwhile.
- `asyncio.run(main())` starts the event loop, runs `main()` to the end, and closes the loop. Call it once, at the top.
- `await asyncio.gather(a(), b(), c())` runs them **concurrently** and returns their results **in the order you passed them**.
- Inside async code, wait with `await asyncio.sleep(s)`, never `time.sleep(s)`.

**3 gotchas**

- Forgetting `await`: you get a coroutine object instead of a result, plus a "coroutine was never awaited" warning.
- `time.sleep`, `requests.get` or heavy CPU work inside `async def` **freezes the whole loop**: nothing else runs.
- Unlike a JavaScript promise, a coroutine doesn't start until it's awaited or wrapped in a task.

**3 interview one-liners**

- *Concurrency vs parallelism?* Concurrency is juggling many waits on one thread; parallelism is doing work at the same time on several cores.
- *When does async help?* When the program mostly **waits** (network, disk, LLM APIs), not when it computes.
- *`gather` vs `create_task`?* `gather` waits for a group; `create_task` starts one coroutine in the background now and gives you a handle.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

Picture **one chef and ten pans**. Each dish has long waiting steps ("simmer 5 minutes"). A sync chef stands at
one pan until it's done, then starts the next. An async chef puts the first pan on, and while it simmers starts
the second, and so on, checking back when a timer rings. Still one chef (one thread), but the kitchen is never idle.

The **event loop** is the chef's list of timers. Every `await` is the chef saying "this pan is simmering, wake me
when it's ready" and moving to another pan.

An LLM call is pure waiting: your program sends a request and the model takes 1 to 20 seconds to answer. Ten
calls one after another take the sum of the times; ten concurrent calls take about as long as the slowest one.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `async function f() {}` | `async def f():` |
| `await fetch(url)` | `await client.get(url)` |
| `Promise.all([a(), b()])` | `await asyncio.gather(a(), b())` |
| `setTimeout` based delay | `await asyncio.sleep(1)` |
| The event loop is always running | You start it: `asyncio.run(main())` |
| Calling `f()` starts it right away | Calling `f()` only creates a coroutine; nothing runs until it's awaited or made a task |

That last row surprises everyone coming from JavaScript.

## Your first coroutine

```python
import asyncio

async def greet(name, delay):
    await asyncio.sleep(delay)          # pretend this is a network call
    return f"hello {name}"

async def main():
    text = await greet("Asha", 0.1)
    print(text)

asyncio.run(main())
```

`greet("Asha", 0.1)` on its own builds a coroutine object. `await` runs it. `asyncio.run` is the bridge from
normal code to async code; you'll usually call it once, in `if __name__ == "__main__":`.

## One after another vs at the same time

```python
import asyncio
import time

async def fake_call(n):
    await asyncio.sleep(0.2)            # each "API call" takes 0.2 s
    return n * 10

async def one_by_one():
    return [await fake_call(n) for n in range(5)]

async def all_at_once():
    return await asyncio.gather(*(fake_call(n) for n in range(5)))

for runner in (one_by_one, all_at_once):
    start = time.perf_counter()
    result = asyncio.run(runner())
    print(runner.__name__, result, f"{time.perf_counter() - start:.1f}s")
```

Output: `one_by_one` takes about 1.0 s, `all_at_once` about 0.2 s, and both return `[0, 10, 20, 30, 40]`.
`gather` keeps the **order of the arguments**, not the order in which calls finished.

## Tasks: start now, collect later

```python
async def main():
    task = asyncio.create_task(fake_call(1))   # starts running at the next await
    print("doing other work...")
    await asyncio.sleep(0.05)
    result = await task                        # wait for it (if it isn't done yet)
    print(result)
```

Keep a reference to every task you create. A task nobody awaits can hide its errors.

## Don't block the loop

```python
async def bad():
    time.sleep(1)            # blocks: every other coroutine is frozen for 1 second

async def good():
    await asyncio.sleep(1)   # yields: others keep running
```

The same goes for sync HTTP libraries (`requests`) and slow CPU work. Use async libraries (`httpx.AsyncClient`,
async SDK clients), or push sync work to a thread with `await asyncio.to_thread(func, arg)`.

## Worked example: ask a fake model three questions at once

```python
import asyncio
import random

async def fake_model(question):
    await asyncio.sleep(random.uniform(0.1, 0.3))     # models take a while
    return f"Answer to {question!r}"

async def main():
    questions = ["What is RAG?", "What is a token?", "What is an embedding?"]
    answers = await asyncio.gather(*(fake_model(q) for q in questions))
    for q, a in zip(questions, answers):
        print(q, "->", a)

asyncio.run(main())
```

The total time is about the slowest single call (≤ 0.3 s) instead of the sum. `zip` lines the answers up with
their questions because `gather` preserves order. The real LLM SDKs you'll use in module C have async clients
that drop straight into this pattern.

## Common mistakes

- Missing `await`, so a coroutine object is printed or stored instead of the result.
- Calling `asyncio.run` inside an already running loop (for example from another `async def`, or in Jupyter).
  Inside async code, just `await`.
- Using `time.sleep` or `requests` in async code.
- Firing off hundreds of concurrent calls at a rate-limited API. The next lesson limits concurrency.
- Making CPU-heavy code async and expecting a speed-up. Async only helps with waiting.

## Interview questions

**1. What is the event loop?**
The scheduler that runs coroutines. When one awaits something that isn't ready, the loop switches to another ready coroutine, and resumes the first when its result arrives.

**2. What happens when you call an `async def` function without `await`?**
You get a coroutine object and nothing runs. Python warns "coroutine was never awaited" if it's garbage collected unused.

**3. How do you run several API calls concurrently?**
`results = await asyncio.gather(*(call(x) for x in items))`, or create tasks and await them. Results come back in argument order.

**4. Why is `time.sleep` wrong inside a coroutine?**
It blocks the only thread, so the event loop can't run anything else until it returns. `await asyncio.sleep` yields control instead.

**5. Does async make code faster?**
It makes waiting overlap, so I/O-bound programs finish sooner. It doesn't speed up CPU work; for that use processes or native libraries.

## Predict the output

```python
import asyncio

async def job(name, delay):
    print("start", name)
    await asyncio.sleep(delay)
    print("end", name)
    return name

async def main():
    result = await asyncio.gather(job("A", 0.2), job("B", 0.1))
    print(result)

asyncio.run(main())
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
start A
start B
end B
end A
['A', 'B']
```

Both jobs start before either finishes. B waits less, so it ends first. `gather` still returns the results in the
order you passed the jobs: A, then B.
