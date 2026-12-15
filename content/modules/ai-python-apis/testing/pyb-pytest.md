# pytest: assertions, fixtures, parametrize and mocking

## 5-minute revision card

**Key rules**

- A test is a function named `test_...` in a file named `test_*.py`. Check things with a plain `assert`.
- `pytest.raises(ValueError, match="...")` checks an error; `pytest.approx(0.3)` compares floats.
- A **fixture** is a function marked `@pytest.fixture`; a test asks for it by naming it as a parameter.
- Built-in fixtures: `tmp_path` (a fresh folder), `monkeypatch` (change env vars and attributes for one test), `capsys` (captured output).
- `@pytest.mark.parametrize("a, b", [(1, 2), (3, 4)])` runs one test once per row.

**3 gotchas**

- Comparing floats with `==`: `0.1 + 0.2 == 0.3` is `False`. Use `pytest.approx`.
- Tests that depend on each other's order or on shared state pass alone and fail together. Keep each test independent.
- A test that never fails is useless. Break the code on purpose once and watch the test go red.

**3 interview one-liners**

- *Fixture vs setUp?* Fixtures are requested by name, composable and scoped; they replace most setUp/tearDown code.
- *What should you mock?* The edges you don't control (network, clock, LLM APIs), not your own logic.
- *What makes a good test?* It's fast, independent, checks one behaviour, and fails for the right reason.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A test is a **smoke alarm** you install once and then forget. It costs a minute to fit and it screams the moment
a later change breaks something. An alarm that never makes a sound when you hold a match under it isn't
protecting you, so you test the tests too: break the code on purpose and check that something goes red.

LLM apps need this more than most code: prompts, parsing, retries and cost maths change often, and the model
itself is unpredictable. The deterministic parts around the model are where tests pay off most.

## Coming from JavaScript (Jest)

| Jest | pytest |
|---|---|
| `test("adds", () => { expect(add(1, 2)).toBe(3) })` | `def test_adds(): assert add(1, 2) == 3` |
| `expect(fn).toThrow(/bad/)` | `with pytest.raises(ValueError, match="bad"): fn()` |
| `toBeCloseTo(0.3)` | `== pytest.approx(0.3)` |
| `beforeEach` | a fixture |
| `test.each([...])` | `@pytest.mark.parametrize` |
| `jest.spyOn`, `process.env` changes | `monkeypatch` |
| `npx jest -t name` | `pytest -k name` |

## Plain assert

```python
import pytest

def slugify(title: str) -> str:
    return "-".join(title.lower().split())

def test_slugify():
    assert slugify("Hello World") == "hello-world"
    assert slugify("  many   spaces ") == "many-spaces"

def test_float_maths():
    assert 0.1 + 0.2 == pytest.approx(0.3)

def test_bad_input():
    with pytest.raises(AttributeError):
        slugify(None)
```

When an `assert` fails, pytest shows both sides of the comparison. No special matcher methods to learn.

## The code under test for the lab

```python
# pricing.py
import json
import os
from pathlib import Path

PRICES = {"small": (0.5, 1.5), "large": (3.0, 15.0)}    # dollars per million tokens (input, output)


def cost(model: str, input_tokens: int, output_tokens: int) -> float:
    if model not in PRICES:
        raise KeyError(f"unknown model {model!r}")
    if input_tokens < 0 or output_tokens < 0:
        raise ValueError("token counts can't be negative")
    p_in, p_out = PRICES[model]
    return (input_tokens * p_in + output_tokens * p_out) / 1_000_000


def load_log(path: Path) -> list[dict]:
    """One JSON object per line; blank lines are skipped."""
    return [json.loads(line) for line in Path(path).read_text(encoding="utf-8").splitlines() if line.strip()]


def total_cost(path: Path) -> float:
    return round(sum(cost(r["model"], r["in"], r["out"]) for r in load_log(path)), 6)


def budget() -> float:
    return float(os.environ.get("MONTHLY_BUDGET", "50"))
```

## Worked example: fixtures, parametrize and monkeypatch

```python
# test_pricing.py
import json

import pytest

import pricing


@pytest.mark.parametrize(
    ("model", "tokens_in", "tokens_out", "expected"),
    [
        ("small", 1_000_000, 0, 0.5),
        ("small", 0, 1_000_000, 1.5),
        ("large", 2_000, 1_000, 0.021),
        ("large", 0, 0, 0.0),
    ],
)
def test_cost(model, tokens_in, tokens_out, expected):
    assert pricing.cost(model, tokens_in, tokens_out) == pytest.approx(expected)


def test_unknown_model():
    with pytest.raises(KeyError, match="unknown model"):
        pricing.cost("huge", 1, 1)


def test_negative_tokens():
    with pytest.raises(ValueError):
        pricing.cost("small", -1, 0)


@pytest.fixture
def log_file(tmp_path):
    path = tmp_path / "usage.jsonl"
    rows = [{"model": "small", "in": 1000, "out": 500}, {"model": "large", "in": 2000, "out": 1000}]
    path.write_text("\n".join(json.dumps(r) for r in rows) + "\n\n", encoding="utf-8")
    return path


def test_load_log_skips_blank_lines(log_file):
    assert len(pricing.load_log(log_file)) == 2


def test_total_cost(log_file):
    assert pricing.total_cost(log_file) == 0.02225


def test_budget_default(monkeypatch):
    monkeypatch.delenv("MONTHLY_BUDGET", raising=False)
    assert pricing.budget() == 50.0


def test_budget_from_env(monkeypatch):
    monkeypatch.setenv("MONTHLY_BUDGET", "12.5")
    assert pricing.budget() == 12.5
```

- `parametrize` turns one test into four, and each row is reported separately, so you see exactly which case failed.
- `log_file` is a fixture built on the built-in `tmp_path`: every test that names it gets its own new file, and
  pytest cleans up afterwards.
- `monkeypatch` changes an environment variable for one test only and puts it back afterwards. It can also replace
  a function: `monkeypatch.setattr(pricing, "PRICES", {...})`.

Put fixtures used by several test files in a `conftest.py` next to them; pytest finds it automatically.

## Running tests well

```text
pytest -q                 short output
pytest -v                 one line per test
pytest -k budget          only tests whose name contains "budget"
pytest -x                 stop at the first failure
pytest --lf               re-run only the tests that failed last time
pytest -s                 show print() output while tests run
```

Coverage (which lines your tests ran) needs the `pytest-cov` plugin: `pytest --cov=pricing`. It isn't used in this
lesson's lab. Treat coverage as a hint about what's untested, not as a score to maximise.

## Do your tests catch bugs?

Coverage tells you which lines ran, not whether your asserts would notice a mistake. A stronger check is to
plant a bug (a **mutant**) and see whether any test fails. If none does, a real bug of that kind would slip
through too. Tools such as `mutmut` automate this; the assignment below has you do it in the browser.

## Common mistakes

- Testing implementation details (private helpers, exact log text) instead of behaviour, so every refactor breaks tests.
- One giant test that checks ten things. When it fails you don't know which.
- Calling real APIs (an LLM, a payment provider) in unit tests: slow, flaky and they cost money.
- Forgetting `match=` in `pytest.raises`, so the wrong error of the same type still passes.
- Changing `os.environ` directly in a test instead of `monkeypatch`, which leaks into the next test.

## Interview questions

**1. How do fixtures work in pytest?**
A fixture is a function decorated with `@pytest.fixture`; any test (or fixture) that lists its name as a parameter receives its return value, and code after a `yield` runs as cleanup. Scope controls how often it's rebuilt.

**2. When would you use parametrize?**
When the same behaviour should hold for many inputs: one test function, a table of cases, and a separate pass/fail for each row.

**3. What's the difference between `monkeypatch` and a mock?**
`monkeypatch` swaps attributes, env vars or dict items for one test and restores them; a mock (`unittest.mock`) is a fake object that records calls. You often use `monkeypatch` to put a mock in place.

**4. How do you test code that reads files?**
Write the input into `tmp_path` in the test (or a fixture) and pass that path, so tests never touch real files and clean up automatically.

**5. Is 100% coverage enough?**
No. Coverage shows lines that ran, not whether asserts would catch wrong results. Check important tests by breaking the code on purpose (mutation testing).

## Predict the output

```python
import pytest

print(0.1 + 0.2 == 0.3)
print(0.1 + 0.2 == pytest.approx(0.3))
with pytest.raises(ZeroDivisionError) as info:
    1 / 0
print("caught:", info.value)

def add(a, b):
    return a + b

assert add(2, 2) == 4
print("done")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
False
True
caught: division by zero
done
```

Floating-point maths gives `0.30000000000000004`, so `==` fails and `approx` passes. `pytest.raises` swallows the
expected error and keeps it in `info.value`. A passing `assert` prints nothing.
