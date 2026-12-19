# The agent loop from scratch

## 5-minute revision card

**Key rules**

- The loop: send the history and the tools → if the model asks for tools, run them and add the results → repeat →
  when it answers in text, stop.
- An agent needs **several** ways to stop: an answer, a step limit, a token budget, and "it keeps asking for the same thing".
- Always record **why** it stopped. "Out of steps" must never look like an answer.
- Log every step: the tool, the arguments, the result, whether it failed.
- A failing tool is information for the model, not a crash.

**3 gotchas**

- Returning the last text as the answer when the reply was cut off (`max_tokens`).
- Checking only the number of steps. One step with a huge tool result can cost more than ten small ones.
- Forgetting that one reply can ask for several tools. Each one needs its own result.

**3 interview one-liners**

- *What's the simplest agent?* A `for` loop around a model call, with tools and a step limit.
- *How do you stop a runaway agent?* A maximum number of steps, a token or money budget, a timeout, and a check for repeated calls.
- *How do you debug one?* Read the trace: each tool call with its arguments and result, in order.

---

**Track:** AI Engineer · **Agents**.

## Mental model

A **detective with a notebook**. They look at everything in the notebook, decide on one thing to check, go and
check it, write down what they found, and look again. The model is the detective's thinking. Your code is the
legs, the notebook and the boss who says "you have eight visits and then I want your report".

## From a tool loop to an agent

You wrote a tool loop in module C: `ask_with_tools`. It worked, but it raised an error after five steps and
told you nothing about what happened on the way. This lesson turns it into something you could run in an app. It
adds three things: more ways to **stop**, a **record** of every step, and a **reason** for stopping.

| It stops because | What your app should do |
|---|---|
| `answer` | show it |
| `max_steps`, `budget` | say the job isn't finished; show what was found, offer to continue |
| `repeating` | the model is stuck; usually a tool's error message isn't helping it |
| `max_tokens` | the reply was cut off; allow a longer reply |
| `refusal` | show a polite message and log it |

## Worked example: `agent.py`

```python
# agent.py: an agent is a model, some tools and a loop with several ways to stop.
import json
from dataclasses import dataclass, field
from typing import Callable

from llm import assistant_message


@dataclass
class Tool:
    name: str
    description: str
    parameters: dict                    # JSON schema for the arguments
    fn: Callable


@dataclass
class Step:
    number: int
    tool: str
    arguments: dict
    result: str
    is_error: bool


@dataclass
class Run:
    answer: str | None = None
    stopped: str = ""                   # "answer", "max_steps", "budget", "repeating", "max_tokens" or "refusal"
    steps: list[Step] = field(default_factory=list)
    tokens: int = 0
    messages: list[dict] = field(default_factory=list)


class Agent:
    def __init__(self, client, tools: list[Tool], system: str, *, max_steps: int = 8,
                 token_budget: int = 20_000, on_step: Callable[[Step], None] | None = None):
        self.client, self.system = client, system
        self.tools = {t.name: t for t in tools}
        self.max_steps, self.token_budget, self.on_step = max_steps, token_budget, on_step

    def run(self, question: str) -> Run:
        run = Run(messages=[{"role": "user", "content": question}])
        specs = [{"name": t.name, "description": t.description, "parameters": t.parameters}
                 for t in self.tools.values()]
        last_request = None
        for _ in range(self.max_steps):
            reply = self.client.complete(run.messages, system=self.system, tools=specs, max_tokens=500)
            run.tokens += reply.usage.input_tokens + reply.usage.output_tokens
            if reply.stop_reason != "tool_use":
                run.stopped = "answer" if reply.stop_reason == "end" else reply.stop_reason
                run.answer = reply.text if run.stopped == "answer" else None
                return run

            # The same calls twice in a row: the model is stuck, and paying for more steps won't help.
            request = [(c.name, c.arguments) for c in reply.tool_calls]
            if request == last_request:
                run.stopped = "repeating"
                return run
            last_request = request

            run.messages.append(assistant_message(reply))
            for call in reply.tool_calls:
                result, is_error = self.call_tool(call)
                step = Step(len(run.steps) + 1, call.name, call.arguments, result, is_error)
                run.steps.append(step)
                if self.on_step:
                    self.on_step(step)
                run.messages.append({"role": "tool", "tool_call_id": call.id, "content": result, "is_error": is_error})
            if run.tokens >= self.token_budget:
                run.stopped = "budget"
                return run
        run.stopped = "max_steps"
        return run

    def call_tool(self, call) -> tuple[str, bool]:
        tool = self.tools.get(call.name)
        if tool is None:
            return f"error: unknown tool '{call.name}'. Available: {', '.join(self.tools)}", True
        try:
            return json.dumps(tool.fn(**call.arguments)), False
        except Exception as err:                     # a broken tool must not break the agent
            return f"error: {type(err).__name__}: {err}", True
```

How to read it:

- **`Run`** is what you get back: the answer, why it stopped, the steps, the tokens and the full history.
- **The "repeating" check** compares this turn's calls with the last turn's. The same question gets the same answer,
  so running it again is a waste. If you have a tool where repeating is normal ("is the report ready yet?"),
  make the tool itself wait, or leave that tool out of the check.
- **`call_tool` catches every `Exception`.** That's usually bad style, but here the loop has to survive any tool. The
  error text goes to the model, which can often fix its own call. Don't put secrets in error messages.
- **The budget is checked after the tools run**, so a run can go a little over. It's a brake, not a wall.

The shop gives it something to do:

```python
# shop.py: a tiny bike-hire shop. Plain functions first; the agent only ever sees them as tools.
from agent import Tool

BIKES = [
    {"id": "B1", "type": "city", "free": True},
    {"id": "B2", "type": "city", "free": False},
    {"id": "B3", "type": "electric", "free": True},
]
PRICE_PER_HOUR = {"city": 4, "electric": 9}


def find_bikes(type: str) -> list[dict]:
    if type not in PRICE_PER_HOUR:
        raise ValueError(f"unknown type '{type}'. Use one of: {', '.join(PRICE_PER_HOUR)}")
    return [b for b in BIKES if b["type"] == type and b["free"]]


def get_price(type: str, hours: int) -> dict:
    return {"type": type, "hours": hours, "euros": PRICE_PER_HOUR[type] * hours}


def _schema(**properties) -> dict:
    return {"type": "object", "properties": properties, "required": list(properties), "additionalProperties": False}


TYPE = {"type": "string", "enum": ["city", "electric"]}
SHOP_TOOLS = [
    Tool("find_bikes", "List the bikes of one type that are free right now.", _schema(type=TYPE), find_bikes),
    Tool("get_price", "Price in euros for hiring one bike type for a number of hours.",
         _schema(type=TYPE, hours={"type": "integer"}), get_price),
]
```

And a script to watch it work:

```python
# try_agent.py: watch the loop. LLM_PROVIDER=fake (the default) replays a script and costs nothing.
import os

from agent import Agent
from llm import FakeLLM, ToolCall, make_client
from shop import SHOP_TOOLS

SCRIPT = [
    ToolCall("c1", "find_bikes", {"type": "e-bike"}),
    ToolCall("c2", "find_bikes", {"type": "electric"}),
    ToolCall("c3", "get_price", {"type": "electric", "hours": 3}),
    "Yes: electric bike B3 is free, and 3 hours costs 27 euros.",
]
client = FakeLLM(SCRIPT) if os.getenv("LLM_PROVIDER", "fake") == "fake" else make_client()


def show(step):
    print(f"{step.number}. {step.tool}({step.arguments}) -> {step.result}")


agent = Agent(client, SHOP_TOOLS, "You help customers of a bike-hire shop. Use the tools for facts.", on_step=show)
run = agent.run("Is an e-bike free, and what does 3 hours cost?")
print(f"[{run.stopped}] {run.answer}")
```

```text
1. find_bikes({'type': 'e-bike'}) -> error: ValueError: unknown type 'e-bike'. Use one of: city, electric
2. find_bikes({'type': 'electric'}) -> [{"id": "B3", "type": "electric", "free": true}]
3. get_price({'type': 'electric', 'hours': 3}) -> {"type": "electric", "hours": 3, "euros": 27}
[answer] Yes: electric bike B3 is free, and 3 hours costs 27 euros.
```

Look at step 1. The scripted model guessed `e-bike`, and the error said which values exist, so step 2 was right.
A good error message is worth more than a longer prompt.

## Testing an agent without a model

The fake plays the model's part, so each test can force one situation: a tool that fails, a model that loops for
ever, a reply that's cut off. You're testing **your loop**, not the model's intelligence. Judging how good the
answers are is a different job, called evaluation ("Evals in CI", module F).

```python
# test_agent.py
from agent import Agent
from llm import FakeLLM, Reply, ToolCall, Usage
from shop import SHOP_TOOLS


def make(replies, **kwargs):
    fake = FakeLLM(replies)
    return Agent(fake, SHOP_TOOLS, "Be helpful.", **kwargs), fake


def test_several_steps_then_an_answer():
    agent, fake = make([ToolCall("1", "find_bikes", {"type": "electric"}),
                        ToolCall("2", "get_price", {"type": "electric", "hours": 3}), "27 euros."])
    run = agent.run("Price for 3 hours?")
    assert (run.stopped, run.answer) == ("answer", "27 euros.")
    assert [s.tool for s in run.steps] == ["find_bikes", "get_price"]
    assert '"euros": 27' in fake.requests[2]["messages"][-1]["content"]


def test_a_failing_tool_is_reported_to_the_model():
    agent, fake = make([ToolCall("1", "find_bikes", {"type": "tandem"}), "Sorry, no tandems."])
    run = agent.run("Tandem?")
    assert run.steps[0].is_error and "Use one of: city, electric" in run.steps[0].result
    assert fake.requests[1]["messages"][-1]["is_error"] is True


def test_unknown_tools_never_run():
    agent, _ = make([ToolCall("1", "delete_bikes", {}), "ok"])
    assert "unknown tool" in agent.run("?").steps[0].result


def test_stops_when_the_model_repeats_itself():
    agent, fake = make([ToolCall("1", "find_bikes", {"type": "city"})])       # the last reply repeats for ever
    run = agent.run("?")
    assert (run.stopped, run.answer, len(fake.requests)) == ("repeating", None, 2)


def test_stops_at_max_steps():
    hours = iter(range(100))
    agent, fake = make(lambda req: ToolCall("x", "get_price", {"type": "city", "hours": next(hours)}), max_steps=4)
    assert agent.run("?").stopped == "max_steps" and len(fake.requests) == 4


def test_stops_at_the_token_budget():
    big = Reply("", "fake", "tool_use", Usage(900, 200), [ToolCall("1", "find_bikes", {"type": "city"})])
    agent, _ = make([big], token_budget=1000)
    assert agent.run("?").stopped == "budget"


def test_a_cut_off_reply_is_not_an_answer():
    agent, _ = make([Reply("The price is", "fake", "max_tokens")])
    run = agent.run("?")
    assert (run.stopped, run.answer) == ("max_tokens", None)
```

## Common mistakes

- `while True` with no limit. One confused model, one very large bill.
- Printing instead of recording. You can't test or search a `print`.
- Hiding tool errors from the model ("something went wrong"). Tell it what was wrong and what's allowed.
- Making the system prompt do the loop's job ("stop after 5 steps"). Count in code.

## Interview questions

**1. Write the agent loop in words.**
Send the messages and tool definitions. If the reply asks for tools, append the reply, run each call, append each
result with its id, and go again. If it's a finished text reply, return it. Stop early on a step, token or
repetition limit.

**2. What stop conditions would you add?**
A final answer, a step limit, a token or cost budget, a wall-clock timeout, repeated identical calls, and the user
pressing cancel.

**3. Why return the reason for stopping?**
The app has to behave differently: an unfinished run shown as an answer is a silent error. It's also the first
thing to count in production: how many runs end without an answer?

**4. How do you test an agent loop?**
With a fake model that replays scripted tool calls and replies, and checks on the requests the loop sent. No
network, no cost, the same result every time.

**5. A tool raised an exception in the middle of a run. What should happen?**
Catch it, send a short and useful error back as that call's result, log the details, and let the model decide what
to do next.

## Predict the output

```python
calls = [("price", 1), ("price", 2), ("price", 2), ("price", 3)]
last, used = None, 0
for step, call in enumerate(calls, 1):
    if call == last:
        print("repeating at", step)
        break
    last, used = call, used + 400
    if used >= 1000:
        print("budget at", step)
        break
else:
    print("finished")
print(used)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
repeating at 3
800
```

Step 3 repeats step 2, so the loop stops before it counts or runs anything. The `else` of a `for` runs only when
the loop ends without `break`.
