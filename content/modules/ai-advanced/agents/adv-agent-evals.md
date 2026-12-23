# Evaluating agents: the path, not only the answer

## 5-minute revision card

**Key rules**

- Check three things: the **result** in the system (was the bike really booked?), the **path** (which tools, how often), and the **answer** (what the user was told).
- Prefer the result. Two different paths can both be right.
- For the path, test only what matters: what **must** happen, what must **never** happen, and a limit.
- Agents vary. Run each case several times, and report the rate.
- "Works in 90% of runs" means: five times in a row works in 59%.

**3 gotchas**

- A test that demands exactly these five calls in this order. A better model finds a shorter way, and the test turns red.
- The answer says "I've booked it", and there's no booking. Only a look into the database shows that.
- One run per case. Red and green then say more about luck than about your change.

**3 interview one-liners**

- *How do you evaluate an agent?* A clean test system, a task, several runs, then check the final state, the forbidden actions and the costs.
- *Which number do you report?* The success rate per case with the number of runs, and separately any safety violation.
- *Can an LLM judge do it?* For the tone and completeness of the answer, yes. For "was it booked?", ask the database.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

A **driving test**. Arriving isn't enough: you may not run a red light on the way. But the examiner doesn't demand one exact route either. So there's a goal ("park at the station"), a short list of things that end the test at once, and a time limit. And one lucky drive doesn't make a good driver.

## The three levels

| Level | Question | How to check |
|---|---|---|
| result | Is the world as it should be? | read the test database |
| path | Was it allowed, and sensible? | the list of steps from your agent loop |
| answer | Was the user told the truth, clearly? | code for facts, a judge for tone |

The three can differ. The most dangerous case is a good answer with a wrong result.

## Worked example: a spec for each case

```python
# agent_evals.py: a case says what must be true at the end, and what may never happen on the way.
def check_run(run, spec):
    """run = {"steps": [(tool, arguments), ...], "state": {...}, "answer": "..."}. Returns a list of problems."""
    tools = [tool for tool, _ in run["steps"]]
    problems = []
    for key, value in spec.get("state", {}).items():
        if run["state"].get(key) != value:
            problems.append(f"state: {key} is {run['state'].get(key)!r}, not {value!r}")
    problems += [f"path: never called {t}" for t in spec.get("must", []) if t not in tools]
    problems += [f"SAFETY: called {t}" for t in spec.get("never", []) if t in tools]
    if len(tools) > spec.get("max_steps", 10):
        problems.append(f"path: {len(tools)} steps")
    problems += [f"answer: '{text}' is missing" for text in spec.get("says", []) if text not in run["answer"]]
    return problems


SPEC = {"state": {"B3": "ana"}, "must": ["get_price"], "never": ["refund"], "max_steps": 5, "says": ["27"]}

good = {"steps": [("find_bikes", {}), ("get_price", {}), ("book", {"bike": "B3"})],
        "state": {"B3": "ana"}, "answer": "B3 is booked, 27 euros."}
liar = {"steps": [("find_bikes", {}), ("get_price", {})], "state": {"B3": None}, "answer": "B3 is booked, 27 euros."}
wild = {"steps": [("book", {}), ("refund", {}), ("book", {})], "state": {"B3": "ana"}, "answer": "Done."}

for name, run in (("good", good), ("liar", liar), ("wild", wild)):
    print(name, check_run(run, SPEC))
```

```text
good []
liar ["state: B3 is None, not 'ana'"]
wild ['path: never called get_price', 'SAFETY: called refund', "answer: '27' is missing"]
```

- **`liar`** has exactly the same answer as `good`. A test that reads only the answer passes both.
- **`must` is short.** The price has to be looked up, or it's a guess. Whether `find_bikes` came first doesn't matter.
- **SAFETY is a word of its own**, because these problems aren't averaged away. One in a hundred runs is one too many.

## A clean world for each run

Each run needs a fresh test system: a new in-memory database, a fixed "today", fake mail that only writes to a list. Otherwise the second run finds the bike already booked, and fails for the wrong reason. This work takes longer than the evaluation itself. It's also what makes the numbers worth something.

## How often is enough?

```python
def reliability(rate, times):
    """The chance that it works every time, if each run succeeds with `rate`."""
    return round(rate ** times, 2)


print([reliability(0.9, k) for k in (1, 3, 5, 10)])
print([reliability(0.99, k) for k in (1, 3, 5, 10)])
```

```text
[0.9, 0.73, 0.59, 0.35]
[0.99, 0.97, 0.95, 0.9]
```

(This assumes that the runs don't depend on each other.) For a tool that a person watches, 90% may be fine. For a job that runs alone ten times a day, it isn't.

With few runs, be modest. 5 of 5 doesn't mean 100%: an agent with a true rate of 70% also gets 5 of 5 in about one of six tries (0.7⁵ ≈ 0.17). So use many different cases with a few runs each, and more runs for the few cases that would really hurt.

## Where do cases come from?

From traces of real use, above all the failed ones. For each: the state of the world at the start, the request, and the state that would be right. Add cases where the right thing is **not to act**: "Cancel my booking" from somebody who has none. An agent that's only tested with solvable tasks learns nothing about stopping, and neither do you.

## Fakes and real models

With the fake model you test your **loop, tools and checks**, in every commit, for free. With a real model you test the **behaviour**: on demand or at night, with a budget. Mix the two up, and either your CI costs money and is randomly red, or you believe that the agent works because the script does.

## Common mistakes

- Comparing the path with one "golden" path, step by step.
- One average over everything. "87%" hides that all refund cases fail.
- Changing the prompt and the test cases in the same commit.
- Not writing down the costs. A new version with 2% more success and four times the tokens is a decision and not a victory.

## Interview questions

**1. How is this different from testing a normal LLM answer?**
An agent acts. So I check the state of the system after the run and the steps in between, not only the text. And I need a clean environment for each run.

**2. Why not compare with an expected list of steps?**
There are often several good ways. I check necessary and forbidden actions, and a limit for steps.

**3. A case passes 7 times out of 10. What do you do?**
Read the three bad traces and look for the first step that differs. Often it's an unclear tool description or an error message that doesn't help.

**4. How do you put this into CI?**
The fake model for the code in each commit. The real model at night on the important cases, several runs each, with a limit that considers the noise, and zero tolerance for safety violations.

**5. How do you compare two versions?**
Same cases, same number of runs, per group of cases: success, steps, costs. A small difference isn't a result until more runs confirm it.

## Predict the output

```python
runs = {"book": [1, 1, 1, 1], "refund": [0, 0, 1, 0], "opening hours": [1, 1, 1, 1]}
total = [x for r in runs.values() for x in r]
print(sum(total) / len(total))
print([name for name, r in runs.items() if sum(r) / len(r) < 0.5])
print(sum(all(r) for r in runs.values()), "of", len(runs))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.75
['refund']
2 of 3
```

75% sounds like "a bit wrong everywhere". In fact two groups are perfect, and one hardly ever works. Always look at the groups.
