# Designing tools a model uses well

## 5-minute revision card

**Key rules**

- The model sees only the **name**, the **description** and the **schema**. Write them for a new colleague who can't ask questions.
- Make wrong calls **impossible** where you can: choices as an `enum`, limits on numbers, patterns for ids, no extra fields.
- Errors are **instructions**: what was wrong, and what to do instead.
- Anything that changes data should be **idempotent**: running it twice does the same as running it once.
- Return **little**: only what the next step needs. Cut long results and say how to ask for less.

**3 gotchas**

- Writing the schema by hand next to the function. They drift apart. Generate one from the other.
- One tool per API endpoint. Give the model **tasks** ("search bookings"), not your database tables.
- Two tools that sound alike (`get_user`, `fetch_user_info`). The model will pick the wrong one.

**3 interview one-liners**

- *What makes a good tool description?* What it does, when to use it, when not to, and what it returns.
- *Why do tools need idempotency?* Models and networks retry. Without it, a retry books or pays twice.
- *How should a tool fail?* With a short message the model can act on.

---

**Track:** AI Engineer · **Agents**.

## Mental model

Tools are **buttons on a machine used by someone who has never seen it**. If two buttons look the same, they'll
press the wrong one. If a button says "PROC-7", they'll guess. Good machines have few buttons, clear labels, a plug
that only fits one way round, and a message that says "close the door first" and not "error 12".

## The same tool, bad and good

| | Bad | Good |
|---|---|---|
| Name | `data` | `search_bikes` |
| Description | "Gets data" | "Find bikes that are free to hire now. Use it before book_bike, to get a bike id." |
| Argument | `q: string` | `type`: one of `city`, `electric` |
| Limits | none | `limit` from 1 to 20, default 5 |
| Error | `KeyError: 'e-bike'` | "type: Input should be 'city' or 'electric'" |
| Result | every column of every row | ids and a total |

A quick test: give the name, description and schema to a friend, and ask them to fill in a call for "I need an
e-bike". If they hesitate, the model will too.

## Worked example: `tooling.py`

Python already knows the name, the types and the docstring. So build the tool from the function:

```python
# tooling.py: turn a typed Python function into a tool that is hard to misuse.
import inspect
import json
from typing import Callable

from pydantic import ConfigDict, ValidationError, create_model

from agent import Tool


def _advice(err: ValidationError) -> str:
    """One short line per problem, written for the model that has to fix it."""
    lines = []
    for e in err.errors():
        where = ".".join(str(p) for p in e["loc"]) or "arguments"
        lines.append(f"{where}: {e['msg']}")
    return "; ".join(lines)


def make_tool(fn: Callable, *, max_chars: int = 2000) -> Tool:
    """Name, description and schema come from the function, so they can't drift apart."""
    if not fn.__doc__:
        raise ValueError(f"{fn.__name__} needs a docstring: it's all the model knows about the tool")
    fields = {name: (p.annotation, ... if p.default is inspect.Parameter.empty else p.default)
              for name, p in inspect.signature(fn).parameters.items()}
    Args = create_model(fn.__name__, __config__=ConfigDict(extra="forbid"), **fields)

    def call(**arguments):
        try:
            args = Args.model_validate(arguments)
        except ValidationError as err:
            raise ValueError(_advice(err)) from None
        result = fn(**{name: getattr(args, name) for name in fields})
        text = json.dumps(result)
        if len(text) > max_chars:
            return {"truncated": True, "start": text[:max_chars], "hint": "Ask for less: add a filter or a smaller limit."}
        return result

    return Tool(fn.__name__, inspect.cleandoc(fn.__doc__), Args.model_json_schema(), call)
```

- **`create_model`** builds a Pydantic model from the function's parameters. It gives us the JSON schema for the
  model **and** the validation for its arguments, from one source.
- **`extra="forbid"`** puts `additionalProperties: false` in the schema and refuses made-up arguments.
- **`_advice`** turns Pydantic's report into one line per problem. The model fixes `limit: Input should be less than or
  equal to 20` on its next try.
- **`max_chars`** stops one careless result from filling the context window. The hint says what to do next.

Now two tools that use it:

```python
# booking.py: two well-designed tools. One reads; one writes, and is safe to repeat.
from typing import Annotated, Literal

from pydantic import Field

from tooling import make_tool

BIKE_FREE = {"B1": True, "B2": False, "B3": True}
BOOKINGS: dict[str, dict] = {}          # idempotency key -> booking


def search_bikes(
    type: Annotated[Literal["city", "electric"], Field(description="Use 'electric' for e-bikes.")],
    limit: Annotated[int, Field(ge=1, le=20, description="Most results to return.")] = 5,
) -> dict:
    """Find bikes that are free to hire now.

    Use it before book_bike, to get a bike id. Returns ids only; for prices use get_price.
    """
    prefix = {"city": ("B1", "B2"), "electric": ("B3",)}[type]
    free = [b for b in prefix if BIKE_FREE[b]]
    return {"bikes": free[:limit], "total": len(free)}


def book_bike(
    bike_id: Annotated[str, Field(pattern=r"^B\d+$", description="An id from search_bikes, like B3.")],
    hours: Annotated[int, Field(ge=1, le=24)],
    request_id: Annotated[str, Field(min_length=4, description="Any unique text. Reuse it when you retry.")],
) -> dict:
    """Book one bike for a customer. Retrying with the same request_id never books twice."""
    if request_id in BOOKINGS:
        return {**BOOKINGS[request_id], "repeated": True}
    if not BIKE_FREE.get(bike_id):
        raise ValueError(f"{bike_id} is not free. Call search_bikes for ids you can book.")
    BIKE_FREE[bike_id] = False
    BOOKINGS[request_id] = {"booking": f"K{len(BOOKINGS) + 1}", "bike_id": bike_id, "hours": hours}
    return BOOKINGS[request_id]


BOOKING_TOOLS = [make_tool(search_bikes), make_tool(book_bike)]
```

## Idempotency: safe to repeat

Think about `book_bike`. The booking is made, but the reply is lost because the network drops. The agent sees a
timeout and tries again. Without `request_id` the customer gets two bikes and two bills. With it, the second call
finds the first booking and returns it.

Here the model makes up the `request_id`. That's enough to show the idea, but a model can forget to reuse it. In a
real app, let **your code** make the key, for example from the conversation id and the order, so the model can't get it wrong.

Some tools are idempotent already. "Set the status to closed" can run ten times. "Add one to the count" can't.

## Testing the tools

Most agent bugs are tool bugs, and tools are plain functions, so test them hard:

```python
# test_tooling.py
import pytest

import booking
from agent import Agent
from llm import FakeLLM, ToolCall
from tooling import make_tool


@pytest.fixture(autouse=True)
def clean_shop():
    booking.BIKE_FREE.update(B1=True, B2=False, B3=True)
    booking.BOOKINGS.clear()


def call(name, **arguments):
    agent = Agent(FakeLLM(), booking.BOOKING_TOOLS, "")
    return agent.call_tool(ToolCall("1", name, arguments))


def test_the_schema_comes_from_the_function():
    tool = booking.BOOKING_TOOLS[0]
    assert tool.name == "search_bikes" and tool.description.startswith("Find bikes")
    assert tool.parameters["properties"]["type"]["enum"] == ["city", "electric"]
    assert tool.parameters["required"] == ["type"] and tool.parameters["additionalProperties"] is False


def test_errors_tell_the_model_what_to_do():
    text, is_error = call("search_bikes", type="e-bike", limit=99)
    assert is_error and "type: Input should be 'city' or 'electric'" in text and "limit:" in text
    assert "Call search_bikes" in call("book_bike", bike_id="B2", hours=2, request_id="r-01")[0]


def test_extra_arguments_are_refused():
    assert call("search_bikes", type="city", admin=True)[1] is True


def test_a_retry_does_not_book_twice():
    first, _ = call("book_bike", bike_id="B3", hours=2, request_id="r-01")
    again, _ = call("book_bike", bike_id="B3", hours=2, request_id="r-01")
    assert '"booking": "K1"' in first and '"repeated": true' in again
    assert len(booking.BOOKINGS) == 1


def test_big_results_are_cut_with_a_hint():
    def dump() -> list:
        """Return far too much."""
        return ["x" * 50] * 100
    result = make_tool(dump, max_chars=200).fn()
    assert result["truncated"] and len(result["start"]) == 200 and "filter" in result["hint"]


def test_a_tool_needs_a_description():
    with pytest.raises(ValueError, match="docstring"):
        make_tool(lambda: 1)
```

## Common mistakes

- Returning raw HTML or a whole database row. The model pays for every character, and it hides the useful part.
- Descriptions that explain how it's built ("calls the v2 endpoint") and not when to use it.
- Asking the model for things your code knows: the user's id, today's date, the currency.
- Adding a tool for every feature. Start with three to five, and add one when a real task needs it.

## Interview questions

**1. How do you write a tool description?**
Say what it does, when to use it and when not to, what each argument means with an example, and what comes back.
Then watch real runs and fix the words where the model goes wrong.

**2. How do you stop a model from sending bad arguments?**
A tight schema: enums, ranges, patterns and no extra fields. Use strict mode where the provider has it, and still
validate on your side, because a schema can't check that a bike exists.

**3. What is idempotency, and why does it matter more with agents?**
Repeating an operation has the same effect as doing it once. Agents retry after timeouts and confusing errors, so a
repeat will happen sooner or later.

**4. A tool returns 200 KB of JSON. What do you do?**
Return only the fields the task needs, add filters and a limit with a small default, and cut what's still too long,
with a hint. Or save it to a file and return a short summary and the path.

**5. How many tools should an agent have?**
As few as the job needs. With many, group them, load them only when they're relevant, or route to a smaller agent
with its own set.

## Predict the output

```python
done = {}

def pay(euros, key):
    if key in done:
        return {**done[key], "repeated": True}
    done[key] = {"id": len(done) + 1, "euros": euros}
    return done[key]

print(pay(10, "a"))
print(pay(99, "a"))
print(pay(10, "b"))
print(len(done))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{'id': 1, 'euros': 10}
{'id': 1, 'euros': 10, 'repeated': True}
{'id': 2, 'euros': 10}
2
```

The second call has a key we know, so the old payment comes back, even though the amount is different. Real payment
systems go further and return an error when the same key arrives with other details.
