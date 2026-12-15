# Tool calling: letting the model ask your code to act

## 5-minute revision card

**Key rules**

- A **tool** is a function you describe to the model: a `name`, a `description` (when to use it) and a JSON
  schema for its arguments. The model never runs anything. It **asks**; your code decides and runs.
- The loop: send the question with the tools → the reply has stop reason **tool use** and one or more calls →
  run each → send the results back, matched by **id** → repeat until the model answers in text.
- Anthropic: `tool_use` blocks (`id`, `name`, `input`); results are `tool_result` blocks (`tool_use_id`,
  `content`, optional `is_error`), all in **one** user message. OpenAI Responses: `function_call` items
  (`call_id`, `name`, `arguments` as a JSON string); results are `function_call_output` items.
- Send the model's reply back **unchanged** (including reasoning or thinking items), then your results.
- Safety: only tools in your **allowlist** can run; validate arguments; ask a human before anything that
  spends money, deletes or sends; cap the number of steps.

**3 gotchas**

- Forgetting to return a result for **every** call id. The next request is rejected.
- Crashing the loop when a tool fails. Return the error as the result (`is_error`) and let the model recover.
- Vague tool descriptions. The description is a prompt: say what it does, when to use it and what it returns.

**3 interview one-liners**

- *What is function calling?* The model returns a structured request to call one of your functions; your app runs it and sends back the result.
- *Who executes the tool?* Your code, always. The model only proposes a call with arguments.
- *How do you keep tool use safe?* Allowlist, argument validation, least privilege, human confirmation for side effects, and step limits.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

The model is a **manager on the phone** who can't touch the office computers. You read them the list of
things the office can do. They say "please look up the weather in Paris". You check that's allowed, do it,
and read back the answer. They may ask for two things at once, or ask again, and finally give their reply. If
they ask for something odd ("delete all files"), you say no. **You hold the keys.**

## Describing a tool

```python
weather_tool = {
    "name": "get_weather",
    "description": "Current temperature in Celsius for a city. Use it when the user asks about the weather now.",
    "parameters": {
        "type": "object",
        "properties": {"city": {"type": "string", "description": "City name, for example Paris"}},
        "required": ["city"],
        "additionalProperties": False,
    },
}
print(weather_tool["name"], list(weather_tool["parameters"]["properties"]))
```

That neutral shape becomes `input_schema` for Anthropic and a `{"type": "function", ...}` entry for OpenAI;
`llm.py` converts it. Adding `"strict": true` to a tool (both providers support it) makes the arguments match the
schema exactly.

## One round trip, in both styles

What goes back to each provider after the model asked for the weather (simplified):

```python
# Anthropic Messages: the assistant content unchanged, then ONE user message with every result
anthropic_messages = [
    {"role": "user", "content": "Weather in Paris?"},
    {"role": "assistant", "content": [
        {"type": "tool_use", "id": "toolu_1", "name": "get_weather", "input": {"city": "Paris"}}]},
    {"role": "user", "content": [
        {"type": "tool_result", "tool_use_id": "toolu_1", "content": '{"celsius": 18}'}]},
]

# OpenAI Responses: the output items unchanged, then a function_call_output per call
openai_input = [
    {"role": "user", "content": "Weather in Paris?"},
    {"type": "function_call", "call_id": "call_1", "name": "get_weather", "arguments": '{"city": "Paris"}'},
    {"type": "function_call_output", "call_id": "call_1", "output": '{"celsius": 18}'},
]
print(len(anthropic_messages), len(openai_input))
```

Reasoning models add one more rule: the reasoning (Anthropic `thinking` blocks, OpenAI `reasoning` items) that
came with a tool call must be sent back too, unchanged. That's why `llm.py` keeps the provider's raw output in
`Reply.raw` and `assistant_message(reply)` replays it. The adapter check for this module confirmed both SDKs
resend those items.

## Choosing whether to call a tool

By default the model decides (`tool_choice` "auto"). You can also forbid tools for one turn ("none"). Forcing a
specific tool exists on many APIs, but some of the newest models reject forced choices; prompting ("use the
lookup tool before answering") plus `strict` tools is the portable approach. Ollama supports tools on models that
have them (`qwen3:0.6b` does) but not `tool_choice`.

## Worked example: the tool loop

```python
# tools.py: the tool-calling loop. The model asks; your code decides and runs; you send results back.
import json

from llm import assistant_message

WEATHER = {"paris": 18, "tokyo": 24}

TOOLS = [
    {"name": "get_weather", "description": "Current temperature in Celsius for a city.",
     "parameters": {"type": "object", "properties": {"city": {"type": "string"}},
                    "required": ["city"], "additionalProperties": False}},
]


def get_weather(city: str) -> dict:
    key = city.strip().lower()
    if key not in WEATHER:
        raise ValueError(f"no data for {city}")
    return {"city": city, "celsius": WEATHER[key]}


REGISTRY = {"get_weather": get_weather}               # only these names can ever run


def run_tool(call) -> tuple[str, bool]:
    """Returns (content, is_error). Errors go back to the model as text instead of crashing the loop."""
    fn = REGISTRY.get(call.name)
    if fn is None:
        return f"unknown tool {call.name}", True
    try:
        return json.dumps(fn(**call.arguments)), False
    except (TypeError, ValueError) as err:
        return f"error: {err}", True


def ask_with_tools(client, question: str, max_steps: int = 5) -> str:
    messages = [{"role": "user", "content": question}]
    for _ in range(max_steps):
        reply = client.complete(messages, tools=TOOLS, max_tokens=300)
        if reply.stop_reason != "tool_use":
            return reply.text
        messages.append(assistant_message(reply))
        for call in reply.tool_calls:                    # the model may ask for several at once
            content, is_error = run_tool(call)
            messages.append({"role": "tool", "tool_call_id": call.id, "content": content, "is_error": is_error})
    raise RuntimeError(f"no final answer after {max_steps} steps")
```

```python
# test_tools.py
import json

import pytest

from llm import FakeLLM, Reply, ToolCall
from tools import ask_with_tools, run_tool


def test_one_tool_call_then_an_answer():
    fake = FakeLLM([ToolCall("c1", "get_weather", {"city": "Paris"}), "It is 18 degrees in Paris."])
    assert ask_with_tools(fake, "Weather in Paris?") == "It is 18 degrees in Paris."
    second = fake.requests[1]["messages"]
    assert second[-1]["role"] == "tool" and second[-1]["tool_call_id"] == "c1"
    assert json.loads(second[-1]["content"]) == {"city": "Paris", "celsius": 18}


def test_parallel_calls_each_get_a_result():
    both = Reply("", "fake-model", "tool_use", tool_calls=[
        ToolCall("a", "get_weather", {"city": "Paris"}), ToolCall("b", "get_weather", {"city": "Tokyo"})])
    fake = FakeLLM([both, "Paris 18, Tokyo 24."])
    ask_with_tools(fake, "Paris and Tokyo?")
    results = [m for m in fake.requests[1]["messages"] if m["role"] == "tool"]
    assert [r["tool_call_id"] for r in results] == ["a", "b"]


def test_errors_are_sent_back_not_raised():
    assert run_tool(ToolCall("x", "get_weather", {"city": "Atlantis"})) == ("error: no data for Atlantis", True)
    assert run_tool(ToolCall("x", "delete_files", {})) == ("unknown tool delete_files", True)
    assert run_tool(ToolCall("x", "get_weather", {"town": "Paris"}))[1] is True


def test_the_loop_has_a_step_limit():
    looping = FakeLLM([ToolCall("c", "get_weather", {"city": "Paris"})])
    with pytest.raises(RuntimeError, match="no final answer"):
        ask_with_tools(looping, "?", max_steps=3)
    assert len(looping.requests) == 3
```

Read `run_tool` carefully. It's the **security boundary**: only names in `REGISTRY` can run, the arguments are
passed as keywords (a wrong name raises `TypeError`, which becomes an error result), and nothing crashes the
loop. In a real app you'd also validate arguments with Pydantic and check the user is allowed to do this.

## Tools with side effects

Reading the weather is harmless. Sending an email, issuing a refund or deleting a record isn't. For those:

- **Confirm first.** Return "needs confirmation" to the model, show the user what will happen, and only run it after a yes.
- **Least privilege.** The tool can only do the one thing, for this user, with limits (refund at most the order amount).
- **Log every call** with its arguments and result.
- **Treat tool results as untrusted input.** A web page or email fetched by a tool can contain instructions aimed at the model (lesson 12).

## Common mistakes

- Trusting `arguments` because "the model wrote it". Validate like any user input.
- Returning huge tool results (a whole web page). Trim to what the model needs; it's billed as input.
- Splitting results for one turn across several user messages on Anthropic. Put them all in one.
- No step limit, so a confused model loops (and bills) forever.
- Using tools for things the model can't get wrong anyway, adding a round trip for nothing.

## Interview questions

**1. Walk through a tool call from start to finish.**
Send the question with tool definitions; the model replies with a tool call and its arguments; the app checks
and runs it; the app sends the model's reply plus the result (matched by id); the model writes the final answer,
or asks for another tool.

**2. What happens if a tool raises an exception?**
Catch it and send the error text back as the tool result, marked as an error where the API supports it. The
model can retry with different arguments or explain the problem.

**3. How do you handle parallel tool calls?**
Run each requested call (concurrently if they're independent and safe), then send all results in the next
request, each with its call id.

**4. How do you stop a tool-using model from doing something harmful?**
Only expose safe tools, validate arguments, scope permissions to the user, require confirmation for side
effects, cap steps, log everything, and treat tool output as untrusted.

**5. Tools versus structured outputs?**
Structured outputs shape the final answer. Tools let the model request actions or data in the middle of its
work. Extraction can be done with either; actions need tools.

## Predict the output

```python
import json

REGISTRY = {"add": lambda a, b: a + b}

def run(name, args_json):
    fn = REGISTRY.get(name)
    if fn is None:
        return "unknown tool", True
    try:
        return json.dumps(fn(**json.loads(args_json))), False
    except TypeError as e:
        return "bad arguments", True

print(run("add", '{"a": 2, "b": 3}'))
print(run("add", '{"x": 1}'))
print(run("rm", "{}"))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
('5', False)
('bad arguments', True)
('unknown tool', True)
```

Results are JSON strings, because tool results are sent as text. A wrong argument name raises `TypeError`, which
becomes an error result instead of a crash. Unknown tools never run.
