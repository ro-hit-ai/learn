# Frameworks: when to use one, and which

## 5-minute revision card

**Key rules**

- A framework is the code you wrote in this module (loop, tools, state, approval), plus many integrations, written by someone else.
- Learn the loop first. Then a framework is a shortcut, not a mystery.
- Choose by **what you need**: pause and resume, document search, a coding agent, or handing over between agents.
- Keep **your** code separate: tools, prompts and tests shouldn't import the framework.
- Pin versions. This field moves fast, and tutorials age in months.

**3 gotchas**

- Adding a framework to make one API call.
- Debugging a bad answer inside the framework before you've looked at the **exact prompt** it sent.
- Choosing by stars on GitHub, and not by a small test with your own task.

**3 interview one-liners**

- *Plain code or a framework?* Plain code until I need something it's hard to write well, such as saved state with pauses.
- *What's the cost of a framework?* More layers to debug, changes you don't control, and hidden prompts.
- *How do you stay free to switch?* Keep tools and prompts in my own modules, with a thin adapter.

---

**Track:** AI Engineer · **Agents**.

## Mental model

A framework is a **prefabricated house**. If you want the standard plan, you move in next month. If you want a round staircase, you fight the
walls. Someone who has built a shed by hand knows which walls carry the roof. You've now built the shed.

## The landscape

| Tool | What it is | Choose it when |
|---|---|---|
| Plain code and a provider SDK | what you did here | one agent, short runs, full control |
| **LangGraph** | a graph with saved state | long runs, pauses, fixed and agent steps mixed |
| **LangChain** | `create_agent`, middleware and many integrations, built on LangGraph | a standard agent quickly, easy change of model |
| **LlamaIndex** | data and retrieval first; `FunctionAgent`, `AgentWorkflow` | the hard part is your documents |
| **OpenAI Agents SDK** | agents, handoffs between agents, guardrails | you mostly use OpenAI and need handoffs |
| **Claude Agent SDK** | the engine behind Claude Code, with file, command and web tools built in | the agent works on files and code |

This is what their docs said in December 2026. Check the current docs before you choose. Names and features change.

## The same idea under different names

| Your code | LangChain / LangGraph | OpenAI Agents SDK | LlamaIndex |
|---|---|---|---|
| `Agent.run` | `create_agent(...)`, `.invoke` | `Agent`, `Runner.run_sync` | `FunctionAgent`, `.run` |
| `make_tool` | a typed function with a docstring | a decorated function | a typed function with a docstring |
| `Store.save_thread` | a checkpointer and a `thread_id` | sessions | workflow context |
| `GuardedAgent` | `HumanInTheLoopMiddleware` | human in the loop, guardrails | human in the loop |

Once you can see your own code in the left column, a new framework takes an afternoon to learn, not a month.

A small example of each style (none of them is run in this course's checks, because they need a key):

```python
# Not run in this course's checks: needs `pip install openai-agents` and your own key.
from agents import Agent, Runner

agent = Agent(name="Shop", instructions="You help customers of a bike-hire shop.")
print(Runner.run_sync(agent, "Say hello").final_output)
```

```python
# Not run in this course's checks: needs `pip install llama-index` and a configured model (llm).
from llama_index.core.agent.workflow import FunctionAgent

async def main(llm, get_price):
    agent = FunctionAgent(tools=[get_price], llm=llm, system_prompt="You help customers of a bike-hire shop.")
    print(await agent.run(user_msg="What do 3 hours cost?"))
```

## How to choose: a one-day test

1. Write down what you need that plain code makes hard. If the list is empty, stop here.
2. Pick **one real task** and ten examples with known answers.
3. Build it in plain code (you can: `agent.py` is about 90 lines) and in one framework.
4. Compare: right answers, tokens, time, lines of code. Then break something on purpose, and see how long it takes to find it.
5. Can you print the exact request it sends? If not, don't use it.

## Several agents?

Frameworks make it easy to start a team of agents. Be careful. Each agent sees only part of the story, and messages between them lose details.
Good reasons to split: parts that are truly **independent** (three searches at once), a **separate context** for a job with a lot of reading, or
**different permissions**. "One is the writer and one is the manager" is usually a chain with a costume.

## Common mistakes

- Two frameworks in one app, because each tutorial used another one.
- Business rules inside framework callbacks. They belong in your tools.
- Upgrading on a Friday without tests. Your fake-model tests are the safety net.
- Rebuilding everything in the new popular framework when nothing was broken.

## Interview questions

**1. Would you use a framework for an LLM app?**
Not for single calls or short chains. For agents I start with a plain loop, and I add a framework when I need durable state, human approval or
many integrations.

**2. What are the disadvantages?**
Hidden prompts, deep stack traces, breaking changes, and concepts everyone on the team has to learn.

**3. LangChain and LangGraph: how do they relate?**
LangGraph is the lower layer: state, nodes, edges and checkpoints. LangChain offers ready-made agents and integrations, and its agents run on
LangGraph.

**4. When is LlamaIndex a good choice?**
When most of the work is loading, indexing and searching documents, and the agent is a layer on top of that.

**5. When are several agents better than one?**
When the parts are independent, need separate contexts or need different permissions. Otherwise one agent with good tools is cheaper and easier
to debug.

## Predict the output

```python
neutral = {"name": "get_price", "description": "Price.", "parameters": {"type": "object"}}

anthropic = {"name": neutral["name"], "description": neutral["description"], "input_schema": neutral["parameters"]}
openai = {"type": "function", **neutral}

print(sorted(anthropic))
print(sorted(openai))
print(anthropic["input_schema"] is openai["parameters"])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['description', 'input_schema', 'name']
['description', 'name', 'parameters', 'type']
True
```

Providers and frameworks mostly disagree about the **labels**. The JSON schema inside is the same object, so one tool definition can serve them all.
