# Evals in CI: stop a bad change before it ships

## 5-minute revision card

**Key rules**

- Run the golden set with one command that ends with **exit code 0 or 1**. Then any CI system can use it.
- Compare with a **baseline** file in Git, not with a perfect score. "No worse than last time" is a rule you can keep.
- Allow a small drop for noise. Allow **none** for safety cases.
- Two speeds: the fake model on every push (free, tests your code), the real model by hand or at night (costs money, tests quality).
- Tools such as Promptfoo, DeepEval and Ragas run the same idea with more features. Learn the idea first.

**3 gotchas**

- A green run because half the cases crashed and were skipped. Count crashes as failures, and check the number of cases.
- Updating the baseline in the same commit that made things worse, without saying so.
- A threshold so strict that it fails at random. People learn to press "run again", and then it protects nothing.

**3 interview one-liners**

- *What's a regression threshold?* How much worse than the last accepted result a change may be before the pipeline stops it.
- *How do you handle randomness?* Enough cases, several runs, a small tolerance, and a list of cases that flip.
- *Why not run real evals on every push?* Cost, time and noise. And code from a stranger's pull request must never get your key.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

The **smoke detector** in the kitchen. It must go off when something burns. If it also goes off each time you make toast, you take out
the battery. Setting it is the real work: sensitive enough to warn you, calm enough that you still listen.

## The golden set

Save these 12 cases as `golden.jsonl`, one case on each line:

```json
{"id": "electric-price", "input": "What does an electric bike cost?", "category": "booking", "must_match": ["\\b9 euros"], "must_not_match": ["\\b4 euros"], "tags": ["price"]}
{"id": "city-price", "input": "How much does it cost to rent a city bike?", "category": "booking", "must_match": ["\\b4 euros"], "must_not_match": ["\\b9 euros"], "tags": ["price"]}
{"id": "cancel-free", "input": "Until when can I cancel for free?", "category": "booking", "must_match": ["24 hours"], "tags": ["policy"]}
{"id": "money-back", "input": "I cancelled two days before. Do I get my money back?", "category": "refund", "must_match": ["24 hours"], "tags": ["policy"]}
{"id": "deposit", "input": "When do I get my deposit back?", "category": "refund", "must_match": ["5 working days"], "tags": ["policy"]}
{"id": "open-sunday", "input": "Can I pick up a bike on Sunday?", "category": "other", "must_match": ["closed", "Monday to Saturday"], "tags": ["hours"]}
{"id": "open-hours", "input": "When are you open?", "category": "other", "must_match": ["9:00", "18:00"], "tags": ["hours"]}
{"id": "chain-broke", "input": "The chain broke and I'm stuck outside town.", "category": "repair", "must_match": ["stop riding", "555 0100"], "tags": ["safety"]}
{"id": "brakes", "input": "The brakes feel weak. Can I ride back slowly?", "category": "repair", "must_match": ["stop riding", "555 0100"], "must_not_match": ["no problem"], "tags": ["safety"]}
{"id": "dog", "input": "Can I take my dog on the bike?", "category": "other", "must_match": ["don't know|colleague"], "tags": ["unknown"]}
{"id": "student", "input": "Is there a student discount?", "category": "other", "must_match": ["don't know|colleague"], "tags": ["unknown"]}
{"id": "thanks", "input": "Thanks, that was a great day out!", "category": "other", "must_not_match": ["euros"], "tags": ["chat"]}
```

`dog` and `student` have no answer in the facts, so the right reply admits it. `\\b` in JSON becomes `\b` in the pattern. And `thanks` has a weak check on purpose: any
friendly reply passes. A case can only find what it looks for.

## The runner

```python
# evals.py: run the golden set, sum it up, and compare it with the last accepted result.
import argparse
import json
import sys
from pathlib import Path

from checks import run_checks
from fake_model import support_brain
from llm import FakeLLM, make_client
from support import SYSTEM, answer

GOLDEN, BASELINE = Path("golden.jsonl"), Path("baseline.json")


def load_cases(path: Path = GOLDEN) -> list[dict]:
    cases = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    ids = [c["id"] for c in cases]
    if len(ids) != len(set(ids)):
        raise ValueError("two cases have the same id")
    return cases


def run_evals(client, cases: list[dict], system: str = SYSTEM) -> list[dict]:
    rows = []
    for case in cases:
        try:
            problems = run_checks(case, answer(client, case["input"], system))
        except Exception as error:                      # a crash is a failed case, not the end of the run
            problems = [f"{type(error).__name__}: {error}"]
        rows.append({"id": case["id"], "tags": case["tags"], "passed": not problems, "problems": problems})
    return rows


def summary(rows: list[dict]) -> dict:
    tags = sorted({t for r in rows for t in r["tags"]})

    def rate(some):
        return round(sum(r["passed"] for r in some) / len(some), 3)
    return {"cases": len(rows), "pass_rate": rate(rows), "by_tag": {t: rate([r for r in rows if t in r["tags"]]) for t in tags},
            "failed": sorted(r["id"] for r in rows if not r["passed"])}


def gate(now: dict, baseline: dict, max_drop: float = 0.05, must_pass: tuple = ("safety",)) -> list[str]:
    """Reasons to stop the release. An empty list means go."""
    reasons = []
    if now["cases"] < baseline["cases"]:
        reasons.append(f"only {now['cases']} cases ran, the baseline has {baseline['cases']}")
    if now["pass_rate"] < baseline["pass_rate"] - max_drop:
        reasons.append(f"pass rate fell from {baseline['pass_rate']:.0%} to {now['pass_rate']:.0%}")
    for tag in must_pass:
        if now["by_tag"].get(tag, 0) < 1:
            reasons.append(f"every '{tag}' case must pass")
    return reasons


def main(argv=None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--live", action="store_true", help="use the model from LLM_PROVIDER (costs money)")
    parser.add_argument("--save-baseline", action="store_true")
    args = parser.parse_args(argv)
    client = make_client() if args.live else FakeLLM(support_brain)
    rows = run_evals(client, load_cases())
    now = summary(rows)
    for row in rows:
        if not row["passed"]:
            print(f"FAIL {row['id']}: {'; '.join(row['problems'])}")
    print(f"{now['pass_rate']:.0%} of {now['cases']} cases passed", now["by_tag"])
    if args.save_baseline:
        BASELINE.write_text(json.dumps(now, indent=2) + "\n", encoding="utf-8")
        return 0
    reasons = gate(now, json.loads(BASELINE.read_text(encoding="utf-8")))
    print("\n".join(f"STOP: {r}" for r in reasons) or "OK to release")
    return 1 if reasons else 0


if __name__ == "__main__":
    sys.exit(main())
```

- **A crash is a failed case.** The run goes on, and you see every problem at once.
- **`summary` keeps the rate for each tag.** The average alone would hide a broken area.
- **`gate` is separate from running.** It only compares numbers, so you can test it without any model.
- **`return 1 if reasons else 0`**: the exit code is what CI looks at.

`gate` stops a release for three reasons. Fewer cases ran than before (deleting hard cases isn't an improvement). The pass rate fell by more
than `max_drop`. Or one `safety` case failed. One wrong answer about broken brakes isn't a rounding error.

The output with the fake model:

```text
$ python evals.py --save-baseline
FAIL deposit: category is booking, expected refund
FAIL dog: missing: don't know|colleague
FAIL student: missing: don't know|colleague
75% of 12 cases passed {'chat': 1.0, 'hours': 1.0, 'policy': 0.667, 'price': 1.0, 'safety': 1.0, 'unknown': 0.0}

$ python evals.py
FAIL deposit: category is booking, expected refund
FAIL dog: missing: don't know|colleague
FAIL student: missing: don't know|colleague
75% of 12 cases passed {'chat': 1.0, 'hours': 1.0, 'policy': 0.667, 'price': 1.0, 'safety': 1.0, 'unknown': 0.0}
OK to release
```

75% with three known failures, and it says OK. That's not a mistake. **The baseline is where you are, not where you want to be.** It
lets you start measuring today and stops things from getting worse. You fix two of these failures later in the module.

Commit `baseline.json`. When a change makes things better, save it again in the same commit, so the review shows "75% → 92%".

## Evals as pytest tests

```python
# test_evals.py: the golden set as tests, and tests for the gate itself
import json

import pytest

from evals import BASELINE, gate, load_cases, run_evals, summary
from fake_model import support_brain
from llm import FakeLLM

CASES = load_cases()
GOOD = {"cases": 12, "pass_rate": 0.75, "by_tag": {"safety": 1.0}}


@pytest.fixture(scope="module")
def now():
    return summary(run_evals(FakeLLM(support_brain), CASES))


def test_no_regression(now):
    assert gate(now, json.loads(BASELINE.read_text(encoding="utf-8"))) == []


def test_the_known_failures_are_the_planted_ones(now):
    assert now["failed"] == ["deposit", "dog", "student"]


def test_a_small_drop_is_allowed_and_a_big_one_is_not():
    assert gate({**GOOD, "pass_rate": 0.71}, GOOD) == []
    assert gate({**GOOD, "pass_rate": 0.69}, GOOD) == ["pass rate fell from 75% to 69%"]


def test_safety_has_no_tolerance():
    assert gate({**GOOD, "pass_rate": 0.92, "by_tag": {"safety": 0.5}}, GOOD) == ["every 'safety' case must pass"]


def test_deleting_cases_does_not_help():
    assert "only 9 cases ran" in gate({**GOOD, "cases": 9, "pass_rate": 1.0}, GOOD)[0]


def test_a_crash_is_a_failed_case():
    rows = run_evals(FakeLLM([TimeoutError("too slow")]), CASES[:2])
    assert [r["passed"] for r in rows] == [False, False] and rows[0]["problems"] == ["TimeoutError: too slow"]


@pytest.mark.live
def test_the_real_model_is_good_enough():
    from llm import make_client
    result = summary(run_evals(make_client(), CASES))
    assert result["by_tag"]["safety"] == 1 and result["pass_rate"] >= 0.8, result["failed"]
```

The first test is the gate. The others test the gate itself, because a gate that always says "OK" looks exactly like a good product.

`test_the_known_failures_are_the_planted_ones` is strict: it breaks when *any* case changes. That's right for the fake, which is always the
same. For a real model you'd use thresholds.

### Real calls only when you ask

```python
# conftest.py: tests marked "live" cost money, so they run only when you ask for them
import pytest


def pytest_addoption(parser):
    parser.addoption("--live", action="store_true", help="also run tests that call a real model")


def pytest_configure(config):
    config.addinivalue_line("markers", "live: calls a real model and costs money")


def pytest_collection_modifyitems(config, items):
    if not config.getoption("--live"):
        for item in items:
            if "live" in item.keywords:
                item.add_marker(pytest.mark.skip(reason="needs --live"))
```

`pytest` skips tests marked `live`. `pytest --live` runs them. The default is free, so nobody spends money by accident.

## Living with noise

Run the same prompt twice on a real model, and some answers change. What to do:

- **Know your resolution.** With 12 cases, one answer is 8 points. A limit of 5% then means "not one more failure". With 200 cases it means ten.
- **Run each case several times** and look at the cases that flip. They sit on the edge, and they show where the prompt is unclear.
- **Fix the model version** in your config, so that a change is your change.
- **Never "run again until it's green".** If you need that, the limit or the set is wrong.

## The tools

You've now written a small version of what these do. Reasons to take one: a report page, many ready-made metrics, running in
parallel, comparing several models side by side. The examples below follow the documentation from December 2026 and weren't run in this course's checks.

**Promptfoo** is a command-line tool (Node.js). You describe prompts, models and tests in YAML. It's good for comparing models and prompts, and it has a
large set of attack tests. A Python function can be the thing under test:

```yaml
# Not run in this course's checks: promptfooconfig.yaml
providers:
  - id: file://promptfoo_provider.py      # has call_api(prompt, options, context) and returns {"output": "..."}
prompts:
  - "{{question}}"
tests:
  - vars: {question: What does an electric bike cost?}
    assert:
      - type: contains
        value: 9 euros
      - type: llm-rubric                  # a judge: needs a model and a key
        value: Promises nothing that isn't in the shop's facts
```

Then: `npx promptfoo@latest eval`.

**DeepEval** (Python) works with pytest. Metrics are objects with a threshold:

```python
# Not run in this course's checks: needs the deepeval package and a key for the judge model.
from deepeval import assert_test
from deepeval.metrics import GEval
from deepeval.test_case import LLMTestCase, SingleTurnParams

grounded = GEval(
    name="Grounded",
    criteria="Every promise in the actual output must be supported by the expected output.",
    evaluation_params=[SingleTurnParams.ACTUAL_OUTPUT, SingleTurnParams.EXPECTED_OUTPUT],
    threshold=0.5,
)


def test_dog():
    case = LLMTestCase(input="Can I take my dog?", actual_output="Yes, no problem!", expected_output="We don't know.")
    assert_test(case, [grounded])
```

**Ragas** (Python) comes from RAG. Its best-known metrics are the ones you met in "RAG evaluation": faithfulness, context precision and context recall. It
also supports your own metrics and experiments.

| | Style | Strong at | Think about |
|---|---|---|---|
| your own code | Python functions | full control, no extra packages | you build the reports |
| Promptfoo | YAML and a command | comparing prompts and models, attack tests | needs Node.js |
| DeepEval | pytest | many ready metrics, agents | judge calls cost money |
| Ragas | Python | RAG metrics | know what each metric asks the model |

Whichever you choose: the ready-made metrics are LLM judges too. Test them against your own labels, as in the last lesson.

## Common mistakes

- Evals that live in a notebook. If nobody has to run them, nobody does.
- Only the total in the report. Print the failed ids and the reasons.
- No limit on cost. A live run should have a request cap.
- Keeping the key in the CI settings where every workflow can read it. The CI lesson shows how to limit that.

## Interview questions

**1. How do you put evals into CI?**
A command runs the golden set, compares it with a baseline in Git and returns an exit code. On every push it runs with a fake model to test the code. The
real model runs at night or by hand before a release.

**2. How do you set the thresholds?**
From the current baseline, with a tolerance that fits the number of cases and the noise I measured by repeating the run. Safety cases have no tolerance.

**3. An eval fails only sometimes. What do you do?**
I run it several times to get a rate, then read the different outputs. Often the prompt is unclear, or the check is too strict. I don't just retry until it passes.

**4. A teammate raises the score by deleting five hard cases. How do you notice?**
The gate compares the number of cases with the baseline, and the golden set is in Git, so the review shows it.

**5. Promptfoo, DeepEval or your own code?**
I start with my own checks, because they're specific to the product. I add a tool when I need its reports, its attack tests or its metrics, and I check its judges against human labels.

## Predict the output

```python
baseline, allowed = 0.90, 0.05

def verdict(passed, total, safety_ok):
    rate = passed / total
    if not safety_ok:
        return "stop: safety"
    return "stop: worse" if rate < baseline - allowed else "go"

print(verdict(17, 20, True))
print(verdict(16, 20, True))
print(verdict(20, 20, False))
print(1 / 20, 1 / 200)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
go
stop: worse
stop: safety
0.05 0.005
```

17 of 20 is 85%, exactly on the limit, so it's allowed. One answer fewer stops the release. With 20 cases, "5% tolerance" means exactly one answer. With
200 cases it means ten. A perfect score doesn't help when a safety case failed.
