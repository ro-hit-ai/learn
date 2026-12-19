# LangGraph: your agent as a graph

## 5-minute revision card

**Key rules**

- A graph has **state** (a typed dict), **nodes** (functions that return updates) and **edges** (what runs next).
- A **reducer** says how an update joins the state. No reducer means replace. `operator.add` on a list means append.
- **Conditional edges** choose the next node. A loop is an edge that points back.
- A **checkpointer** saves the state after every step, under a `thread_id`. That gives you memory, resume and pauses.
- `interrupt(value)` pauses inside a node. `Command(resume=answer)` continues.

**3 gotchas**

- After a resume, the node runs again **from its first line**. Don't send or pay anything before `interrupt()` in the same node.
- `InMemorySaver` forgets everything when the program ends. Use SQLite or Postgres for real pauses.
- A bare `except:` around `interrupt()` catches the pause itself.

**3 interview one-liners**

- *What does LangGraph add to a plain loop?* Saved state, pause and resume, streaming and a graph you can look at.
- *What's a reducer?* The rule for merging a node's update into a state field.
- *How does human approval work?* The node interrupts, the state is saved, and the same thread is resumed with the answer.

---

**Track:** AI Engineer · **Agents**.

## Mental model

A **board game with a save button**. The squares are nodes, the arrows are edges, and the score sheet is the state. After every move
the game saves itself under your name (`thread_id`). You can stop in the middle of someone's turn, close the box, and carry on
tomorrow from the same square. Your `for` loop from lesson E2 plays the same game, but it has no save button.

## The parts

```python
import operator
from typing import Annotated, TypedDict

from langgraph.graph import END, START, StateGraph


class State(TypedDict):
    notes: Annotated[list[str], operator.add]     # updates are added to the list
    count: int                                    # updates replace the value


def work(state):
    return {"notes": [f"step {state['count'] + 1}"], "count": state["count"] + 1}


def again(state):
    return "work" if state["count"] < 3 else END


graph = StateGraph(State)
graph.add_node("work", work)
graph.add_edge(START, "work")
graph.add_conditional_edges("work", again, ["work", END])
print(graph.compile().invoke({"notes": ["start"], "count": 0}))
```

A node returns **only what changed**. `again` is an ordinary function that returns the name of the next node.

## Worked example: the lesson E2 agent as a graph

```python
# graph_agent.py: the same agent as a LangGraph graph, with saved state and a pause for approval.
import operator
from dataclasses import asdict
from typing import Annotated, TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt

from agent import Agent
from llm import ToolCall


class State(TypedDict):
    messages: Annotated[list[dict], operator.add]       # a reducer: new messages are added to the list
    steps: int                                          # no reducer: a new value replaces the old one


def build(client, tools, system: str, *, needs_approval=frozenset(), max_steps: int = 8, checkpointer=None):
    helper = Agent(client, tools, system)               # reuse call_tool from our own agent
    specs = [{"name": t.name, "description": t.description, "parameters": t.parameters} for t in tools]

    def model(state: State) -> dict:
        # The state holds plain dicts (easy to save); llm.py wants ToolCall objects.
        history = [{**m, "tool_calls": [ToolCall(**c) for c in m.get("tool_calls", [])]} for m in state["messages"]]
        reply = client.complete(history, system=system, tools=specs, max_tokens=500)
        message = {"role": "assistant", "content": reply.text, "raw": reply.raw,
                   "tool_calls": [asdict(c) for c in reply.tool_calls]}
        return {"messages": [message], "steps": state["steps"] + 1}

    def approval(state: State) -> Command:
        calls = state["messages"][-1]["tool_calls"]
        risky = [c for c in calls if c["name"] in needs_approval]
        if risky and interrupt({"approve": risky}) is not True:         # stops here until someone answers
            return Command(goto="model", update={"messages": [result(c, "The user said no.", True) for c in calls]})
        return Command(goto="tools")

    def run_tools(state: State) -> dict:
        calls = state["messages"][-1]["tool_calls"]
        return {"messages": [result(c, *helper.call_tool(ToolCall(**c))) for c in calls]}

    def after_model(state: State) -> str:
        return "approval" if state["messages"][-1]["tool_calls"] and state["steps"] < max_steps else END

    graph = StateGraph(State)
    graph.add_node("model", model)
    graph.add_node("approval", approval, destinations=("tools", "model"))
    graph.add_node("tools", run_tools)
    graph.add_edge(START, "model")
    graph.add_conditional_edges("model", after_model, ["approval", END])
    graph.add_edge("tools", "model")
    return graph.compile(checkpointer=checkpointer or InMemorySaver())


def result(call: dict, text: str, is_error: bool) -> dict:
    return {"role": "tool", "tool_call_id": call["id"], "content": text, "is_error": is_error}


def start(question: str) -> dict:
    return {"messages": [{"role": "user", "content": question}], "steps": 0}
```

The same agent, drawn:

```text
START ──> model ──(no tool calls, or out of steps)──> END
            │  ▲  ▲
 tool calls │  │  └──────── tools
            ▼  │ "no"         ▲
          approval ───────────┘
                 "yes", or nothing risky
```

- **`model`** is one turn of your loop. It returns one new message, and the reducer adds it to the list.
- **`approval`** is a node of its own, with nothing but the question inside. When it runs again after a resume, there's nothing to repeat by accident.
- **`Command(goto=..., update=...)`** lets a node pick the next node and change the state at the same time.
- **The state holds plain dicts**, not our `ToolCall` objects, so any checkpointer can save it.
- **A refusal answers every call** of that turn, also the harmless ones, because every call needs a result.
- **Out of steps?** The thread then ends with a tool call that has no result. To continue that thread with a real provider, add results
  first ("stopped: out of steps").

```python
# test_graph.py
from langgraph.types import Command

from graph_agent import build, start
from llm import FakeLLM, ToolCall
from shop import SHOP_TOOLS

PRICE = ToolCall("1", "get_price", {"type": "electric", "hours": 3})


def thread(name):
    return {"configurable": {"thread_id": name}}


def test_the_graph_does_what_our_loop_did():
    graph = build(FakeLLM([PRICE, "27 euros."]), SHOP_TOOLS, "")
    out = graph.invoke(start("Price?"), thread("a"))
    assert out["messages"][-1]["content"] == "27 euros." and out["steps"] == 2
    assert '"euros": 27' in out["messages"][-2]["content"]


def test_it_pauses_for_approval_and_resumes():
    fake = FakeLLM([PRICE, "27 euros."])
    graph = build(fake, SHOP_TOOLS, "", needs_approval={"get_price"})
    paused = graph.invoke(start("Price?"), thread("b"))
    assert paused["__interrupt__"][0].value["approve"][0]["name"] == "get_price"
    assert graph.get_state(thread("b")).next == ("approval",)
    done = graph.invoke(Command(resume=True), thread("b"))
    assert done["messages"][-1]["content"] == "27 euros." and len(fake.requests) == 2


def test_a_no_goes_back_to_the_model():
    graph = build(FakeLLM([PRICE, "OK, I won't."]), SHOP_TOOLS, "", needs_approval={"get_price"})
    graph.invoke(start("Price?"), thread("c"))
    done = graph.invoke(Command(resume=False), thread("c"))
    assert [m["content"] for m in done["messages"][-2:]] == ["The user said no.", "OK, I won't."]


def test_threads_remember_and_stay_apart():
    graph = build(FakeLLM(["Hi Ana.", "You are Ana.", "I don't know."]), SHOP_TOOLS, "")
    graph.invoke(start("I'm Ana"), thread("d"))
    second = graph.invoke(start("Who am I?"), thread("d"))
    other = graph.invoke(start("Who am I?"), thread("e"))
    assert len(second["messages"]) == 4 and len(other["messages"]) == 2


def test_the_step_limit_ends_the_run():
    graph = build(FakeLLM([PRICE]), SHOP_TOOLS, "", max_steps=3)
    assert graph.invoke(start("?"), thread("f"))["steps"] == 3
```

In the second test the graph stops and gives back control. Nothing is waiting in memory. `invoke(Command(resume=True), ...)` with the same
`thread_id` loads the state and goes on, and the model isn't called again for the part that was already done.

## Ready-made agents

You rarely build this graph yourself. LangChain's `create_agent` makes one for you:

```python
# Not run in this course's checks: needs `pip install langchain langchain-anthropic` and your own key.
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langgraph.checkpoint.memory import InMemorySaver

agent = create_agent(
    model="anthropic:claude-haiku-5-5",
    tools=[get_price],                    # a typed function with a docstring
    system_prompt="You help customers of a bike-hire shop.",
    middleware=[HumanInTheLoopMiddleware(interrupt_on={"get_price": True})],
    checkpointer=InMemorySaver(),
)
```

Older code uses `create_react_agent` from `langgraph.prebuilt`, which `create_agent` replaced. Because you've built the loop, the tools and
the approval yourself, you know what each line does.

## Loop or graph?

Keep the **plain loop** for one agent that runs for a few seconds. Choose a **graph** when runs have to survive a restart, wait for people, or
mix fixed steps with agent steps. You pay with a dependency, new words and longer error messages.

## Common mistakes

- Returning the whole message list from a node that has an `add` reducer. You get every message twice.
- The same `thread_id` for everyone. Then all users share one conversation.
- Changing the state in place (`state["messages"].append(...)`). Return an update.
- Putting big files in the state. It's saved at every step. Store the path.

## Interview questions

**1. What are state, nodes and edges?**
State is the shared data. Nodes are functions that read it and return updates. Edges say which node comes next, and conditional edges decide
that from the state.

**2. What is a checkpointer for?**
It saves the state after each step under a thread id. That allows conversations over several requests, recovery after a crash, pausing for a
person, and looking back at earlier states.

**3. Why does code before `interrupt()` run twice?**
Resuming starts the node again from the top, and this time `interrupt()` returns the answer. So put side effects after it, in another node, or
make them idempotent.

**4. When would you not use LangGraph?**
For a single call, a short chain or a small agent without pauses. A plain function is easier to read, test and debug.

**5. How do you limit a graph that loops?**
Count steps in the state and route to the end, as here. LangGraph also has a `recursion_limit` setting that raises an error, which is a good
last safety net.

## Predict the output

```python
import operator
from typing import Annotated, TypedDict

from langgraph.graph import END, START, StateGraph

class State(TypedDict):
    log: Annotated[list[str], operator.add]
    last: str

g = StateGraph(State)
g.add_node("a", lambda s: {"log": ["a"], "last": "a"})
g.add_node("b", lambda s: {"log": s["log"] + ["b"], "last": "b"})
g.add_edge(START, "a")
g.add_edge("a", "b")
g.add_edge("b", END)
print(g.compile().invoke({"log": ["start"], "last": ""}))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{'log': ['start', 'a', 'start', 'a', 'b'], 'last': 'b'}
```

Node `b` returned the whole list plus `"b"`, and the reducer **added** that to what was there. It should return only `["b"]`. `last` has no
reducer, so it's replaced.
