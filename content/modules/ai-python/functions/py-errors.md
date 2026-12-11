# Errors and exceptions: try, except, raise and retries

## 5-minute revision card

**Key rules**

- `try:` the risky code, `except SomeError as e:` to handle it, `else:` runs only if nothing failed, `finally:` always runs.
- Catch the **narrowest** exception you can handle: `except ValueError`, not `except Exception`.
- `raise ValueError("age must be >= 0, got -3")`: say what was expected and what you got.
- Custom errors: `class RateLimitError(Exception): pass`.
- `raise NewError(...) from e` keeps the original cause in the traceback.

**3 gotchas**

- A bare `except:` also catches `KeyboardInterrupt` (Ctrl+C) and hides real bugs.
- `except (A, B):` needs a tuple. `except A, B:` is a syntax error in Python 3.
- A `return` inside `finally` swallows the exception. Don't return from `finally`.

**3 interview one-liners**

- *EAFP vs LBYL?* "Easier to ask forgiveness" (try it, catch the error) vs "look before you leap" (check first). Python usually prefers EAFP.
- *`else` on try?* Code that should run only when the `try` block succeeded, kept out of the `try` so its own errors aren't caught by mistake.
- *`raise` with no argument?* Re-raises the exception currently being handled.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

An exception is a **fire alarm**. When something goes wrong, Python stops the current line and the alarm
travels **up** through the callers, function by function, until someone has an `except` that handles that kind
of alarm. If nobody does, the program stops and prints the traceback: the list of rooms the alarm passed through.

Your job is to put handlers only where you can **do something useful**: retry, use a default, or turn a
low-level error into a clear message. Everywhere else, let the alarm travel.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `try { } catch (e) { } finally { }` | `try: ... except ValueError as e: ... finally: ...` |
| `throw new Error("msg")` | `raise ValueError("msg")` |
| `class MyError extends Error {}` | `class MyError(Exception): pass` |
| `new Error("msg", { cause: e })` | `raise MyError("msg") from e` |
| One catch for everything, then check `e instanceof` | Several `except` blocks, one per type |
| `JSON.parse` throws `SyntaxError` | `json.loads` raises `json.JSONDecodeError` (a `ValueError`) |

## try / except / else / finally

```python
import json

def load_settings(text):
    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        print("bad JSON:", e.msg)
        return {}
    else:
        print("parsed", len(data), "keys")
        return data
    finally:
        print("done")          # runs in every case, even after return

load_settings('{"temperature": 0.2}')
load_settings("{oops")
```

`finally` is for clean-up: closing a file, releasing a lock, stopping a timer. In the next topic you'll see
`with` blocks, which do that clean-up for you.

## Common built-in exceptions

| Exception | Typical cause |
|---|---|
| `ValueError` | Right type, bad value: `int("abc")` |
| `TypeError` | Wrong type: `"a" + 1`, wrong number of arguments |
| `KeyError` | Missing dict key: `d["nope"]` |
| `IndexError` | List index out of range |
| `AttributeError` | `None.strip()`: usually a `None` you didn't expect |
| `FileNotFoundError` | Opening a file that isn't there |
| `TimeoutError`, `ConnectionError` | Network calls (your HTTP library has its own subclasses) |

They form a family tree: `except LookupError` catches both `KeyError` and `IndexError`; `except Exception`
catches nearly everything (avoid it except at the very top of a program, where you log and exit).

## Raising your own errors

```python
def set_temperature(value):
    if not isinstance(value, (int, float)):
        raise TypeError(f"temperature must be a number, got {type(value).__name__}")
    if not 0 <= value <= 2:
        raise ValueError(f"temperature must be between 0 and 2, got {value}")
    return float(value)
```

Fail **early and loudly** with a message a tired person can act on. "invalid input" is not that message.

## Custom exceptions and chaining

```python
class LLMError(Exception):
    """Base class for everything our model client can raise."""

class RateLimitError(LLMError):
    pass

def parse_reply(raw):
    try:
        return json.loads(raw)["answer"]
    except (json.JSONDecodeError, KeyError) as e:
        raise LLMError("model reply was not the JSON we asked for") from e
```

Callers can now write `except LLMError:` and catch every problem from your client, or `except RateLimitError:`
for one kind. `from e` keeps the original error visible as "The above exception was the direct cause of...".

## Retries

Network calls to model APIs fail now and then (timeouts, rate limits). A retry loop tries again a few times,
but only for errors that **might go away**:

```python
import time

def call_with_retry(func, attempts=3, wait=1.0):
    for attempt in range(1, attempts + 1):
        try:
            return func()
        except (TimeoutError, ConnectionError):
            if attempt == attempts:
                raise                      # out of tries: let the caller see the real error
            time.sleep(wait * attempt)     # wait a bit longer each time (backoff)
```

Don't retry a `ValueError` or a bad API key: it will fail the same way every time, and you just waste time
and money. The production module adds jitter and the `Retry-After` header.

## Worked example: parse numbers, collect the bad ones

```python
def parse_scores(lines):
    scores, problems = [], []
    for number, line in enumerate(lines, start=1):
        try:
            score = float(line)
            if not 0 <= score <= 1:
                raise ValueError(f"{score} is outside 0..1")
        except ValueError as e:
            problems.append(f"line {number}: {e}")
        else:
            scores.append(score)
    return scores, problems

ok, bad = parse_scores(["0.9", "high", "1.4", "0.25"])
print(ok)    # [0.9, 0.25]
print(bad)   # ["line 2: could not convert string to float: 'high'", 'line 3: 1.4 is outside 0..1']
```

One bad line doesn't kill the whole batch, and every problem is reported with its line number. That's the
pattern for cleaning datasets before you embed them.

## Common mistakes

- `except Exception: pass`. The bug is still there; you just can't see it any more.
- Wrapping 30 lines in one `try`. Keep the `try` block to the line(s) that can fail.
- Retrying every error, including ones that can never succeed.
- Losing the cause: `raise MyError("x")` inside `except` without `from e`.
- Using `assert` to validate user input. Asserts can be switched off with `python -O`; raise a real error.

## Interview questions

**1. What's the order of try / except / else / finally?**
`try` runs first. If it raises, the matching `except` runs; if it doesn't, `else` runs. `finally` runs last in every case, including after a `return`.

**2. Why avoid a bare `except:`?**
It catches everything, including `KeyboardInterrupt` and `SystemExit`, and hides bugs you'd want to see. Catch specific types.

**3. When would you define a custom exception?**
When callers need to tell your errors apart from others, for example an `LLMError` base with `RateLimitError` and `BadResponseError` subclasses.

**4. What does `raise ... from e` do?**
It sets the new exception's `__cause__` to `e`, so the traceback shows both: what went wrong underneath and what it meant at your level.

**5. Which errors should a retry loop retry?**
Only transient ones: timeouts, connection errors, rate limits, 5xx responses. Never validation errors or authentication failures.

## Predict the output

```python
def check(x):
    try:
        print("try")
        value = 10 / x
    except ZeroDivisionError:
        print("except")
        return "zero"
    else:
        print("else")
        return value
    finally:
        print("finally")

print(check(2))
print(check(0))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
try
else
finally
5.0
try
except
finally
zero
```

`finally` runs **before** the function actually hands back its return value, so "finally" prints before the
result. `10 / 2` is `5.0` because `/` always gives a float.
