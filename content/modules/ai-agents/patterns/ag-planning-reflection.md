# Planning and reflection: think first, check after

## 5-minute revision card

**Key rules**

- **ReAct**: think, act, look at the result, think again. It's the plain agent loop, and it adapts at every step.
- **Plan then execute**: write the steps first, then run them one by one. It's easier to show, check and limit.
- Plans go wrong. When a step fails, **replan** with what you know now, a limited number of times.
- **Reflection** means checking a result and trying again. It works well with a **real check** (tests, a parser, a
  rule) and poorly with "are you sure?".
- Modern reasoning models already plan inside a single call. Add planning code only when you need to see or control the plan.

**3 gotchas**

- A plan nobody can check: "research the topic". Good steps have a result you can look at.
- Following a plan after the facts have changed.
- Asking the model to review its own work with no new information. It often approves its own mistakes, or "fixes" a right answer.

**3 interview one-liners**

- *What does ReAct stand for?* Reasoning and acting: the model mixes thinking with tool calls.
- *Plan-then-execute or ReAct?* Plan when the job is long and should be approved or shown; ReAct when each step depends on the last result.
- *When does reflection help?* When something outside the model says what's wrong.

---

**Track:** AI Engineer · **Agents**.

## Mental model

Two ways to cross a city you don't know. **ReAct** is walking and choosing at every corner. You adapt quickly, but
you can wander. **Planning** is drawing the route first. You can show it to a friend, count the streets and notice a
missing bridge. Then a street is closed, so you look at the map again from where you're standing. You don't go back
home and start over.

Reflection is checking the street sign. Asking yourself "am I in the right place?" without looking at a sign doesn't help much.

## ReAct is the loop you already wrote

The name comes from a 2022 paper, from before models had built-in tool calling. The prompt asked for text like this:

```text
Thought: I need to know which electric bikes are free.
Action: find_bikes[electric]
Observation: B3
Thought: Now I need the price.
```

The program read the `Action:` line, ran it and pasted the result back as `Observation:`. Today the API gives you
structured tool calls, and reasoning models do the "Thought" part by themselves, so `agent.py` **is** a ReAct agent.
You still see this format in older tutorials and in small models without tool support.

## Why add a plan?

| | ReAct loop | Plan then execute |
|---|---|---|
| Adapts to surprises | at every step | only when you replan |
| A person can approve it first | no | yes |
| Show progress ("3 of 5") | no | yes |
| Cost | the history grows in one long run | each step starts with a short history, plus the planning calls |
| Risk | wandering | following a bad plan |

## Worked example: `planner.py`

This builds on `workflows.py` (for `ask`) and `agent.py`:

```python
# planner.py: plan first, run the steps with the agent, replan when a step fails, then check the answer.
from dataclasses import dataclass, field
from typing import Callable

from workflows import TEXT, ask, obj

PLAN = obj(steps={"type": "array", "items": TEXT})


@dataclass
class PlanResult:
    answer: str = ""
    done: list[tuple[str, str]] = field(default_factory=list)   # (step, result)
    replans: int = 0
    finished: bool = True


def _bullets(done) -> str:
    return "\n".join(f"- {step}: {result}" for step, result in done) or "none"


def make_plan(client, goal: str, done=(), problem: str = "", max_steps: int = 6) -> list[str]:
    prompt = (f"Goal: {goal}\nAlready done:\n{_bullets(done)}\n"
              f"Write the remaining steps, at most {max_steps}. Each step must be checkable on its own.")
    if problem:
        prompt += f"\nThis failed, plan around it: {problem}"
    return ask(client, prompt, schema=PLAN)["steps"][:max_steps]


def plan_and_run(client, agent, goal: str, max_replans: int = 2) -> PlanResult:
    out = PlanResult()
    steps = make_plan(client, goal)
    while steps:
        step = steps.pop(0)
        run = agent.run(f"Goal: {goal}\nResults so far:\n{_bullets(out.done)}\nDo only this step: {step}")
        if run.stopped == "answer":
            out.done.append((step, run.answer))
            continue
        if out.replans == max_replans:
            out.finished = False
            break
        out.replans += 1
        steps = make_plan(client, goal, out.done, problem=f"{step} ({run.stopped})")
    warning = "" if out.finished else "\nNot every step worked. Say clearly what is missing."
    out.answer = ask(client, f"Goal: {goal}\nResults:\n{_bullets(out.done)}{warning}\nWrite the final answer.")
    return out


def reflect(client, task: str, check: Callable[[str], str | None], max_tries: int = 3) -> tuple[str, bool]:
    """Try, run a REAL check (tests, a parser, a rule) and feed the failure back. check returns None if all is well."""
    answer = ask(client, task)
    for attempt in range(1, max_tries + 1):
        problem = check(answer)
        if problem is None:
            return answer, True
        if attempt < max_tries:
            answer = ask(client, f"{task}\nYour last answer:\n{answer}\nIt failed this check: {problem}\nTry again.")
    return answer, False
```

- **Each step is a fresh agent run.** It gets the goal, the results so far and one step. It doesn't carry the whole
  history of the earlier steps, so the tokens stay low.
- **Replanning sees two things**: what's already done, so it isn't repeated, and what failed, so it isn't tried the same way again.
- **When it gives up, it still answers**, and the prompt asks it to say what's missing. `finished` tells your code as well.
- **`reflect` takes a function.** `check` returns `None` for "fine" or a sentence that describes the problem. That
  sentence is the new information that makes the second try better than the first.

```python
# test_planner.py
import json

from agent import Agent
from llm import FakeLLM, ToolCall
from planner import make_plan, plan_and_run, reflect
from shop import SHOP_TOOLS

STUCK = ToolCall("1", "find_bikes", {"type": "city"})       # sent twice in a row, it stops the agent


def agent_with(replies):
    return Agent(FakeLLM(replies), SHOP_TOOLS, "")


def test_steps_run_in_order_and_see_earlier_results():
    planner = FakeLLM([json.dumps({"steps": ["find a bike", "get the price"]}), "B3 for 27 euros."])
    agent = agent_with([ToolCall("1", "find_bikes", {"type": "electric"}), "B3 is free", "27 euros"])
    result = plan_and_run(planner, agent, "Hire an e-bike")
    assert result.done == [("find a bike", "B3 is free"), ("get the price", "27 euros")]
    assert result.answer == "B3 for 27 euros." and result.replans == 0
    assert "find a bike: B3 is free" in agent.client.requests[-1]["messages"][0]["content"]


def test_a_failed_step_causes_a_new_plan():
    planner = FakeLLM(['{"steps": ["hard step"]}', '{"steps": ["easy step"]}', "Done."])
    result = plan_and_run(planner, agent_with([STUCK, STUCK, "worked"]), "goal")
    assert (result.replans, result.finished, result.done) == (1, True, [("easy step", "worked")])
    assert "hard step (repeating)" in planner.requests[1]["messages"][0]["content"]


def test_replanning_is_limited_and_reported():
    planner = FakeLLM(lambda req: '{"steps": ["again"]}' if req["schema"] else "I could not finish.")
    result = plan_and_run(planner, agent_with([STUCK]), "goal", max_replans=1)
    assert (result.finished, result.replans) == (False, 1)
    assert "Say clearly what is missing" in planner.requests[-1]["messages"][0]["content"]


def test_plans_are_capped():
    assert len(make_plan(FakeLLM([json.dumps({"steps": ["s"] * 50})]), "goal", max_steps=3)) == 3


def valid_json(text):
    try:
        json.loads(text)
    except ValueError as err:
        return str(err)


def test_reflect_uses_a_real_check():
    fake = FakeLLM(["{oops}", '{"ok": 1}'])
    assert reflect(fake, "Return JSON", valid_json) == ('{"ok": 1}', True)
    assert "It failed this check" in fake.requests[1]["messages"][0]["content"]
    assert reflect(FakeLLM(["nope"]), "Return JSON", valid_json, max_tries=2) == ("nope", False)
```

## What counts as a real check?

From strongest to weakest:

1. **Code that knows**: tests, a compiler, a JSON schema, "the parts add up to the total".
2. **A lookup**: does this booking exist? Is this quote really in the source?
3. **A different model call with strict criteria**, as in the evaluator pattern. Useful, but it makes mistakes too.
4. **The same model, asked "are you sure?"** Nearly worthless, and it can talk the model out of a right answer.

## Common mistakes

- Plans of fifteen tiny steps. Each one costs a run. Aim for two to six.
- No limit on replanning, so the agent plans for ever and does nothing.
- Throwing away finished work when a later step fails.
- Reflecting three times by habit. Stop as soon as the check passes.

## Interview questions

**1. Explain ReAct.**
The model alternates between reasoning about what to do, taking an action with a tool, and reading the result, until it
can answer. A modern tool-calling loop does the same with structured calls.

**2. What are the benefits of planning first?**
You can show or approve the plan before anything happens, report progress, limit the cost, and give each step a short,
focused context.

**3. What if step 3 of 5 fails?**
Keep the results of steps 1 and 2, tell the planner what failed and why, get new remaining steps, and limit how often
that can happen. If it still fails, return what you have and say what's missing.

**4. Does self-critique work?**
It works when the check brings outside evidence, such as a failing test. With no new information, models often miss their
own mistakes or change correct answers.

**5. Reasoning models plan on their own. Why write a planner?**
For control: to show it, approve it, save it, resume it, or use a cheaper model for the steps. If you need none of those,
skip it.

## Predict the output

```python
attempts = ["{bad", '{"total": 5}', '{"total": 12}']

def check(text):
    import json
    try:
        data = json.loads(text)
    except ValueError:
        return "not JSON"
    return None if data["total"] == 12 else "wrong total"

for n, text in enumerate(attempts[:2], 1):
    problem = check(text)
    print(n, problem)
    if problem is None:
        break
else:
    print("gave up")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 not JSON
2 wrong total
gave up
```

Only two tries are allowed, so the right third answer is never reached. Each check gave a **different** problem, which
is a sign that it's getting closer. If the same problem comes back twice, more tries rarely help.
