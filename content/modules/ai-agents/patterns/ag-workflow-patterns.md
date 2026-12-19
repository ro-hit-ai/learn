# Workflow patterns: five shapes that cover most jobs

## 5-minute revision card

**Key rules**

- **Chaining**: fixed steps in a row, with cheap checks ("gates") between them.
- **Routing**: classify first, then send each kind of input down its own path.
- **Parallel calls**: split independent work (sectioning), or ask the same thing several times (voting).
- **Orchestrator and workers**: a model splits the job, workers do the parts, a last call combines them.
- **Evaluator and optimizer**: one call writes, another judges against clear criteria, and the feedback goes back, a few rounds at most.

**3 gotchas**

- Running steps in parallel when one needs the other's result.
- Trusting a route or a plan without checking it. The model's label is input, so validate it.
- An evaluator with vague criteria ("is it good?"). It will nearly always say yes.

**3 interview one-liners**

- *Why use a workflow and not an agent?* The path is known, so it's cheaper, faster, and each step can be tested.
- *Parallelization or orchestrator?* In the first, your code knows the pieces; in the second, the model works them out.
- *What's a gate?* A plain-code check between steps that stops a bad result from going further.

---

**Track:** AI Engineer · **Agents**.

## Mental model

A **restaurant kitchen**. Chaining is the line: wash, cut, cook, plate. Routing is the host who sends you to the
bar or to a table. Parallel work is three cooks making three dishes for one table. The orchestrator is the head
chef who reads an unusual order and gives out the jobs. The evaluator is the one who tastes it and sends it back.
In every case, **the kitchen's layout is fixed**. Only the cooking is done by people.

## Choosing a pattern

| The job | Pattern | Number of calls |
|---|---|---|
| Steps always the same, each needs the last one | Chaining | one per step |
| Different kinds of input need different handling | Routing | 2 |
| Independent parts, known in advance | Parallel (sectioning) | one per part |
| One risky yes/no decision | Parallel (voting) | 3 or 5 |
| Parts depend on the input | Orchestrator and workers | 2 + workers |
| Clear criteria, and feedback makes it better | Evaluator and optimizer | 2 per round |

Parallel calls cost the same tokens and take less **time**: three 4-second calls finish in about 4 seconds, not 12.

You can combine them. A support desk might route first, chain the refund path, and use voting for "is this message
abusive?".

## Worked example: `workflows.py`

```python
# workflows.py: five patterns where YOUR code decides the path and the model fills in the steps.
import json
from concurrent.futures import ThreadPoolExecutor


def ask(client, prompt: str, system: str | None = None, schema: dict | None = None):
    """One call. With a schema it returns parsed JSON. Anything but a finished reply is an error."""
    reply = client.complete([{"role": "user", "content": prompt}], system=system, schema=schema, max_tokens=600)
    if reply.stop_reason != "end":
        raise RuntimeError(f"model stopped early: {reply.stop_reason}")
    return json.loads(reply.text) if schema else reply.text


def obj(**properties) -> dict:
    return {"type": "object", "properties": properties, "required": list(properties), "additionalProperties": False}


TEXT = {"type": "string"}


# 1. Chaining: each step works on the last one's output, with a cheap check (a "gate") in between.
def write_reply(client, email: str) -> str:
    facts = ask(client, f"List the customer's questions, one per line.\n<email>{email}</email>")
    questions = [line for line in facts.splitlines() if line.strip()]
    if not questions:                                   # the gate: plain code, no model
        return "Thanks for your message! Could you tell us what you need help with?"
    draft = ask(client, "Answer each question in one sentence.\n" + "\n".join(questions))
    return ask(client, f"Rewrite as a friendly email under 120 words.\n<draft>{draft}</draft>")


# 2. Routing: a cheap call picks the path; each path has its own prompt (or tools, or model).
ROUTES = {
    "refund": "You handle refunds. Ask for the booking number if it is missing.",
    "repair": "You help with broken bikes. Safety first: tell them to stop riding.",
    "other": "You are a general assistant for a bike-hire shop.",
}
ROUTE_SCHEMA = obj(route={"type": "string", "enum": list(ROUTES)})


def route(client, message: str) -> tuple[str, str]:
    try:
        name = ask(client, f"Pick the best route for this message.\n<message>{message}</message>",
                   schema=ROUTE_SCHEMA)["route"]
    except (RuntimeError, ValueError, KeyError):
        name = "other"
    name = name if name in ROUTES else "other"          # never trust a label you didn't check
    return name, ask(client, message, system=ROUTES[name])


# 3. Parallel calls: independent pieces at once (sectioning), or one question several times (voting).
def parallel(client, prompts: list[str], workers: int = 4) -> list[str]:
    with ThreadPoolExecutor(max_workers=workers) as pool:
        return list(pool.map(lambda p: ask(client, p), prompts))       # map keeps the input order


def vote(client, prompt: str, n: int = 3, need: int = 2) -> bool:
    answers = parallel(client, [f"{prompt}\nAnswer only yes or no."] * n)
    return sum(a.strip().lower().startswith("yes") for a in answers) >= need


# 4. Orchestrator and workers: the model decides the pieces, because you can't know them in advance.
PLAN_SCHEMA = obj(tasks={"type": "array", "items": TEXT})


def orchestrate(client, goal: str, max_tasks: int = 5) -> str:
    plan = ask(client, f"Split this into at most {max_tasks} independent tasks.\nGoal: {goal}", schema=PLAN_SCHEMA)
    tasks = plan["tasks"][:max_tasks]
    results = parallel(client, [f"Overall goal: {goal}\nYour task only: {t}" for t in tasks])
    parts = "\n".join(f"<result task={t!r}>{r}</result>" for t, r in zip(tasks, results))
    return ask(client, f"Combine the results into one answer.\nGoal: {goal}\n{parts}")


# 5. Evaluator and optimizer: one call writes, another judges, and the feedback goes back.
JUDGE_SCHEMA = obj(ok={"type": "boolean"}, feedback=TEXT)


def improve(client, task: str, criteria: str, max_rounds: int = 3) -> tuple[str, bool]:
    draft = ask(client, task)
    for round_number in range(1, max_rounds + 1):
        verdict = ask(client, f"Criteria: {criteria}\n<draft>{draft}</draft>\nDoes it meet every criterion?",
                      schema=JUDGE_SCHEMA)
        if verdict["ok"]:
            return draft, True
        if round_number < max_rounds:                   # don't rewrite a draft nobody will check
            draft = ask(client, f"{task}\n<draft>{draft}</draft>\nFix this: {verdict['feedback']}")
    return draft, False
```

Things to notice:

- **`ask` is strict.** A reply that was cut off raises an error. In a chain, half an answer would quietly spoil every later step.
- **The router has a safety net.** Invalid JSON, a missing key or an unknown name all lead to `other`. An enum in the
  schema helps, but the check costs one line.
- **Threads are fine here**, because each call spends its time waiting for the network. `pool.map` returns the results
  in the order you asked, not the order they finished. Module B's `asyncio` version works too.
- **`orchestrate` cuts the plan to `max_tasks`.** Saying "at most 5" in the prompt is a request. The slice is a rule.
- **`improve` returns `False`** when the last draft never passed, so the caller can decide what to do with it.

## Testing the shapes

```python
# test_workflows.py
import json

import pytest

from llm import FakeLLM, Reply
from workflows import ask, improve, orchestrate, parallel, route, vote, write_reply


def prompt_of(request):
    return request["messages"][0]["content"]


def test_chain_passes_each_output_on():
    fake = FakeLLM(["When do you open?", "We open at 9.", "Hi! We open at 9."])
    assert write_reply(fake, "when open??") == "Hi! We open at 9."
    assert "When do you open?" in prompt_of(fake.requests[1]) and "We open at 9." in prompt_of(fake.requests[2])


def test_the_gate_stops_the_chain_early():
    fake = FakeLLM([" "])
    assert "what you need help with" in write_reply(fake, "hello")
    assert len(fake.requests) == 1


def test_routing_uses_the_matching_prompt():
    fake = FakeLLM(['{"route": "repair"}', "Please stop riding."])
    assert route(fake, "My brake snapped") == ("repair", "Please stop riding.")
    assert "Safety first" in fake.requests[1]["system"]


def test_a_bad_route_falls_back():
    assert route(FakeLLM(["not json", "Hello"]), "hi")[0] == "other"
    assert route(FakeLLM(['{"route": "admin"}', "Hello"]), "hi")[0] == "other"


def test_parallel_keeps_the_order():
    fake = FakeLLM(lambda req: prompt_of(req).upper())
    assert parallel(fake, ["a", "b", "c"]) == ["A", "B", "C"]


@pytest.mark.parametrize("answers, passed", [(["Yes", "no", "yes."], True), (["no", "No", "yes"], False)])
def test_voting_needs_a_majority(answers, passed):
    assert vote(FakeLLM(answers + ["unused"]), "Is this spam?") is passed


def test_orchestrator_caps_the_tasks_and_combines():
    def brain(req):
        if req["schema"]:
            return json.dumps({"tasks": ["north", "south", "east"]})
        return "final" if "Combine" in prompt_of(req) else "found " + prompt_of(req)[-5:]
    fake = FakeLLM(brain)
    assert orchestrate(fake, "Compare shops", max_tasks=2) == "final"
    assert len(fake.requests) == 4                       # 1 plan + 2 workers + 1 combine
    assert "found north" in prompt_of(fake.requests[-1])


def test_improve_sends_the_feedback_back():
    fake = FakeLLM(["long", '{"ok": false, "feedback": "shorter"}', "short", '{"ok": true, "feedback": ""}'])
    assert improve(fake, "Write a slogan", "under 5 words") == ("short", True)
    assert "Fix this: shorter" in prompt_of(fake.requests[2])


def test_improve_gives_up_honestly():
    fake = FakeLLM(lambda req: '{"ok": false, "feedback": "no"}' if req["schema"] else "draft")
    assert improve(fake, "t", "c", max_rounds=2) == ("draft", False)
    assert len(fake.requests) == 4                       # write, judge, rewrite, judge


def test_a_cut_off_reply_is_an_error():
    with pytest.raises(RuntimeError, match="max_tokens"):
        ask(FakeLLM([Reply("half", "fake", "max_tokens")]), "?")
```

With parallel calls you can't script replies by position, because you don't know which thread arrives first. That's
why these tests give the fake a **function** that looks at the prompt.

## Common mistakes

- A ten-step chain where three would do. Each step adds delay and one more chance to fail.
- Workers that don't know the overall goal. Give each one the goal **and** its part.
- Letting the writer judge itself in the same call. Use a separate call with its own criteria.
- Voting on questions with no clear answer. You get three different essays.
- Ignoring rate limits: 50 parallel calls can all be refused at once (module C). Limit the workers.

## Interview questions

**1. Name the common LLM workflow patterns.**
Prompt chaining, routing, parallelization (sectioning and voting), orchestrator-workers, and evaluator-optimizer.

**2. When does routing help?**
When different inputs need different prompts, tools or models. Easy questions go to a small, cheap model, and each
prompt stays short because it handles one kind of request.

**3. How do you handle one failure out of ten parallel calls?**
Retry it. If it still fails, carry on with the nine and say what's missing, unless the result is useless without it.
Never drop it silently.

**4. When does an evaluator loop make sense?**
When the criteria are clear and feedback really improves the result, such as a translation or a text with rules. If
code can check it (tests, a schema), use code: it's free and always right.

**5. Orchestrator-workers or an agent?**
The orchestrator plans once, the workers run, and it ends, so the cost is easy to predict. An agent keeps deciding
after each result. Start with the first.

## Predict the output

```python
from concurrent.futures import ThreadPoolExecutor
import time

def work(job):
    name, seconds = job
    time.sleep(seconds)
    return name

jobs = [("slow", 0.2), ("fast", 0.01), ("middle", 0.1)]
with ThreadPoolExecutor(max_workers=3) as pool:
    start = time.perf_counter()
    print(list(pool.map(work, jobs)))
    print(round(time.perf_counter() - start, 1))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['slow', 'fast', 'middle']
0.2
```

`map` keeps the input order, whatever finishes first. The whole batch takes as long as its slowest job, not the sum.
