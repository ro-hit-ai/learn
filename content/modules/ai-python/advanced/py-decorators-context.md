# Decorators and context managers

## 5-minute revision card

**Key rules**

- A decorator is a function that takes a function and returns a new one. `@timed` above `def f` means `f = timed(f)`.
- Inside, define `wrapper(*args, **kwargs)`, call the original, and `return` its result.
- Always put `@functools.wraps(func)` on the wrapper, so the name and docstring survive.
- A context manager sets something up for a `with` block and **always** cleans up, even after an error.
- Fastest way to write one: `@contextlib.contextmanager` with a single `yield` inside `try` / `finally`.

**3 gotchas**

- Forgetting to `return` the result inside the wrapper turns every call into `None`.
- A decorator with arguments needs **three** levels: `def retry(times): def deco(func): def wrapper(...)`.
- `@cache` keeps every result forever, and only works when all arguments are hashable.

**3 interview one-liners**

- *What is a decorator?* Syntax for wrapping a function to add behaviour (logging, timing, caching, retries) without editing it.
- *Why `functools.wraps`?* It copies the original's name, docstring and other metadata onto the wrapper.
- *What does `with` call?* `__enter__` at the start and `__exit__` at the end, which gets any exception.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A decorator is **gift wrapping**. The present (your function) is unchanged inside, but the wrapping can do
things when the gift is opened: note the time, write a log line, check a cache, or try again if something failed.
The `@` line is you saying "wrap this one".

A context manager is a **hotel room key card**. Walking in (`__enter__`) turns the lights on; walking out
(`__exit__`) turns them off, whether you leave calmly or run out because of a fire alarm.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `const logged = withLogging(fn)` | `@with_logging` above `def fn` |
| Higher-order function returning `(...args) => fn(...args)` | `def wrapper(*args, **kwargs): return fn(*args, **kwargs)` |
| `try { } finally { release() }` | `with lock:` / `with open(...) as f:` |
| `using` (newer TS/JS) | `with` |

## Your first decorator

```python
import functools
import time

def timed(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            ms = (time.perf_counter() - start) * 1000
            print(f"{func.__name__} took {ms:.1f} ms")
    return wrapper

@timed
def slow_add(a, b):
    time.sleep(0.05)
    return a + b

print(slow_add(2, 3))
print(slow_add.__name__)     # slow_add, thanks to wraps
```

`*args, **kwargs` lets the wrapper accept whatever the original accepts. `finally` makes sure the time is
printed even if the function raises.

## Decorators with arguments

```python
def retry(times=3, on=(TimeoutError,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except on:
                    if attempt == times:
                        raise
        return wrapper
    return decorator

@retry(times=5)
def call_model(prompt):
    ...
```

Read it as: `retry(times=5)` **returns** a decorator, which is then applied to `call_model`. Libraries such as
`tenacity` give you a fully featured version of this; it's good to know how it works inside.

## Caching with functools

```python
from functools import cache, lru_cache

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(80))                 # instant, because each value is computed once

@lru_cache(maxsize=256)        # keeps only the 256 most recently used results
def embed(text):
    ...                         # an expensive call you don't want to repeat
```

Caching an LLM or embedding call by its input can save real money in development. Use a bounded cache
(`lru_cache(maxsize=...)`) for anything long-running, and only cache **pure** functions: same input, same output.

## Context managers

You already use them: `with open(...) as f:`. Writing your own with a class:

```python
class Timer:
    def __enter__(self):
        self.start = time.perf_counter()
        return self                      # this is what "as t" receives

    def __exit__(self, exc_type, exc, tb):
        self.ms = (time.perf_counter() - self.start) * 1000
        return False                     # False: don't swallow exceptions

with Timer() as t:
    sum(range(100_000))
print(f"{t.ms:.2f} ms")
```

Or with a generator, which is usually shorter:

```python
from contextlib import contextmanager

@contextmanager
def step(name):
    print(f"start {name}")
    try:
        yield                            # the body of the with block runs here
    finally:
        print(f"end {name}")             # runs even if the body raised

with step("retrieval"):
    print("  searching...")
```

Other handy ones: `contextlib.suppress(FileNotFoundError)` ignores one kind of error on purpose, and
`unittest.mock.patch(...)` swaps something out for a test and puts it back afterwards.

## Worked example: count calls to a fake model

```python
import functools

def count_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0                    # functions can hold attributes
    return wrapper

@count_calls
def fake_llm(prompt):
    return f"echo: {prompt}"

fake_llm("hi"); fake_llm("again")
print(fake_llm.calls, fake_llm.__name__)     # 2 fake_llm
```

You'll use this in tests: "the cache should mean the model is called once, not twice".

## Common mistakes

- Missing `return` in the wrapper.
- Missing `@functools.wraps`, so logs and tracebacks say `wrapper` everywhere.
- Writing `@retry` when the decorator expects arguments (`@retry()`), or the reverse.
- `@cache` on a method or a function that takes lists. Lists aren't hashable: `TypeError`.
- Context manager clean-up placed after `yield` without `try` / `finally`: an error in the body skips it.

## Interview questions

**1. Write the skeleton of a decorator.**
`def deco(func):` defines `@functools.wraps(func) def wrapper(*args, **kwargs): ... return func(*args, **kwargs)` and returns `wrapper`.

**2. How does a decorator with arguments work?**
The outer function takes the arguments and returns the real decorator, which takes the function and returns the wrapper: three nested levels.

**3. When is caching a function unsafe?**
When results depend on more than the arguments (time, randomness, a database), when arguments are unhashable, or when an unbounded cache could fill memory.

**4. What do `__enter__` and `__exit__` do?**
`__enter__` runs at the start of the `with` block and its return value goes to `as`. `__exit__` runs at the end with the exception details (or `None`s); returning `True` swallows the exception.

**5. Name some uses of context managers.**
Files, locks, database transactions, timers, temporarily changing settings, and patching things in tests.

## Predict the output

```python
import functools

def shout(func):
    @functools.wraps(func)
    def wrapper(*args):
        return func(*args).upper() + "!"
    return wrapper

def twice(func):
    def wrapper(*args):
        return func(*args) + " " + func(*args)
    return wrapper

@shout
@twice
def hi(name):
    return "hi " + name

print(hi("ana"))
print(hi.__name__)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
HI ANA HI ANA!
wrapper
```

Decorators apply from the bottom up: `hi = shout(twice(hi))`. `twice` runs first, then `shout` uppercases the
whole thing and adds one `!`. The name is `wrapper` because `twice` didn't use `functools.wraps`; `shout`'s
`wraps` copied the name from what it was given, which was already `twice`'s wrapper.
