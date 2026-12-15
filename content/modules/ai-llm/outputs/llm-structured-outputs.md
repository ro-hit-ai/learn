# Structured outputs: JSON schemas and Pydantic

## 5-minute revision card

**Key rules**

- When code reads the reply, ask for **JSON that matches a schema**, not prose. Define the shape once as a
  **Pydantic model** and generate the JSON schema from it.
- Three levels, weakest to strongest: **ask in the prompt** → **JSON mode** (valid JSON, any shape) →
  **structured outputs** (the provider constrains generation to your schema).
- Anthropic: `output_config={"format": {"type": "json_schema", "schema": ...}}`, or `client.messages.parse(...,
  output_format=Model)` → `response.parsed_output`. OpenAI Responses: `text={"format": {"type": "json_schema",
  "name": ..., "schema": ..., "strict": True}}`, or `client.responses.parse(..., text_format=Model)` → `response.output_parsed`.
- Strict modes accept a **subset** of JSON Schema. Keep schemas simple: objects, strings, numbers, booleans,
  enums, lists, nullable fields; every key required; `additionalProperties: false`.
- **Always validate** with Pydantic anyway, and check the stop reason first: a cut-off or refused reply isn't valid JSON.

**3 gotchas**

- Optional fields: strict modes want every key present, so make "optional" mean **nullable** (`str | None`), not missing.
- Range rules like `minimum` or `maxLength` may not be enforced by the provider. Pydantic must check them.
- Huge or deeply nested schemas slow down the first request and are rejected past provider limits.

**3 interview one-liners**

- *How do you get reliable JSON from an LLM?* Schema-constrained structured outputs where available, Pydantic validation always, and a retry with the error message.
- *JSON mode vs structured outputs?* JSON mode guarantees valid JSON; structured outputs guarantee it matches your schema.
- *Why validate if the provider enforces the schema?* Not every rule is enforced, replies can be cut off or refused, and other providers or local models may not enforce anything.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Prose is a **letter**; structured output is a **form**. You can read a letter, but a program needs a form with
labelled boxes. A JSON schema is the blank form; the model fills it in; Pydantic is the clerk who checks every
box before it goes any further. Strict structured outputs make the model *write only inside the boxes*, but you
still keep the clerk.

## Define the shape once, in Pydantic

```python
from pydantic import BaseModel, Field

class Contact(BaseModel):
    name: str
    email: str | None = None
    company: str | None = None
    priority: int = Field(ge=1, le=3)

print(sorted(Contact.model_json_schema()["properties"]))   # ['company', 'email', 'name', 'priority']
```

`model_json_schema()` gives the JSON schema to send; `Contact.model_validate_json(text)` checks the reply. One
definition, two uses, no drift.

## The same request in both styles

```python
# Not run in this course's checks: needs your own key. Both parse() helpers exist in the
# installed SDKs (anthropic 2.21.0, openai 3.69.1).
import anthropic
from openai import OpenAI

email = "Hi, I'm Asha Rao from Acme (asha@example.com). Our invoices are wrong, urgent please!"

claude = anthropic.Anthropic().messages.parse(
    model="claude-haiku-5-5", max_tokens=300, output_config={"effort": "low"},
    system="Extract the contact from the email.",
    messages=[{"role": "user", "content": email}],
    output_format=Contact,                  # the SDK builds the schema and validates the reply
)
print(claude.stop_reason, claude.parsed_output)

oai = OpenAI().responses.parse(
    model="gpt-6-luna", max_output_tokens=300, reasoning={"effort": "low"}, store=False,
    instructions="Extract the contact from the email.",
    input=email,
    text_format=Contact,
)
print(oai.status, oai.output_parsed)
```

The `parse()` helpers are the shortest path when you use one SDK. The lab passes a plain schema through the
neutral `schema=` argument of `llm.py` instead, so the same code works with every provider and the fake.

## Schemas every strict mode accepts

Provider strict modes support a subset of JSON Schema, and the subsets differ. The SDK helpers adjust schemas
for you (the Anthropic SDK, for example, moves rules like `minimum` into the description). Doing the same
yourself makes one schema portable:

- every property listed in `required`, and `additionalProperties: false`;
- optional values as nullable types (`anyOf: [string, null]`), never left out;
- no `default` keys;
- numeric and length limits moved into the `description` (the model still reads them), and checked by Pydantic.

Local models are the weakest link. Ollama's chat endpoint accepts a schema (`response_format`, or `format` in its
own API), but its Responses endpoint doesn't (checked December 2026), so the lab's Ollama adapter puts the schema
in the instructions and relies on validation and retry. That fallback works on any model.

## Worked example: extract, validate, retry once

```python
# extract.py: structured output with Pydantic. Validate every reply; retry once with the error.
import json

from pydantic import BaseModel, Field, ValidationError


class Contact(BaseModel):
    name: str
    email: str | None = None
    company: str | None = None
    priority: int = Field(ge=1, le=3)                 # 1 = urgent, 3 = can wait


SYSTEM = "Extract the contact from the email. Reply with JSON only, matching the schema."


# Keywords that not every provider's structured-output mode accepts. Pydantic still checks them afterwards.
MOVE_TO_DESCRIPTION = ("minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum",
                       "minLength", "maxLength", "pattern", "multipleOf")


def _portable(node):
    if isinstance(node, list):
        return [_portable(n) for n in node]
    if not isinstance(node, dict):
        return node
    out = {k: _portable(v) for k, v in node.items() if k not in ("default", "title")}
    rules = [f"{k}={out.pop(k)}" for k in MOVE_TO_DESCRIPTION if k in out]
    if rules:
        out["description"] = (out.get("description", "") + " (" + ", ".join(rules) + ")").strip()
    if out.get("type") == "object" and "properties" in out:
        out["required"] = list(out["properties"])           # strict modes want every key present
        out["additionalProperties"] = False                 # ...and no others
    return out


def schema_for(model: type[BaseModel]) -> dict:
    """A JSON schema both providers' strict modes accept. Optional fields stay nullable, not missing."""
    return _portable(model.model_json_schema())


def extract(client, email: str, retries: int = 1) -> Contact:
    messages = [{"role": "user", "content": f"<email>\n{email}\n</email>"}]
    schema = schema_for(Contact)
    for attempt in range(retries + 1):
        reply = client.complete(messages, system=SYSTEM, schema=schema, max_tokens=300)
        if reply.stop_reason == "max_tokens":
            raise ValueError("reply was cut off; raise max_tokens")
        try:
            return Contact.model_validate_json(reply.text)
        except ValidationError as err:
            if attempt == retries:
                raise
            messages = messages + [
                {"role": "assistant", "content": reply.text},
                {"role": "user", "content": f"That JSON was invalid: {err.errors()[0]['msg']}. Reply with fixed JSON only."},
            ]
```

```python
# test_extract.py
import pytest
from pydantic import ValidationError

from extract import Contact, extract, schema_for
from llm import FakeLLM, Reply

GOOD = '{"name": "Asha Rao", "email": "asha@example.com", "company": "Acme", "priority": 1}'


def test_valid_json_becomes_a_model():
    fake = FakeLLM([GOOD])
    contact = extract(fake, "Hi, Asha from Acme here, urgent!")
    assert contact == Contact(name="Asha Rao", email="asha@example.com", company="Acme", priority=1)
    assert fake.requests[0]["schema"]["additionalProperties"] is False


def test_invalid_reply_is_retried_with_the_error():
    fake = FakeLLM(['{"name": "Asha", "priority": 7}', GOOD])
    assert extract(fake, "...").priority == 1
    retry = fake.requests[1]["messages"][-1]["content"]
    assert retry.startswith("That JSON was invalid")


def test_gives_up_after_the_retries():
    with pytest.raises(ValidationError):
        extract(FakeLLM(["not json at all"]), "...", retries=1)


def test_cut_off_reply_is_an_error():
    cut = Reply('{"name": "As', "fake-model", "max_tokens")
    with pytest.raises(ValueError, match="cut off"):
        extract(FakeLLM([cut]), "...")


def test_schema_is_strict_and_portable():
    schema = schema_for(Contact)
    assert sorted(schema["required"]) == ["company", "email", "name", "priority"]
    assert schema["additionalProperties"] is False
    priority = schema["properties"]["priority"]
    assert "minimum" not in priority and priority["description"] == "(minimum=1, maximum=3)"
    assert "default" not in schema["properties"]["email"]
```

The order of checks is the important part: **cut off?** (raise, a bigger limit is needed) → **valid?** (return)
→ **invalid** (send the reply and the first error back, ask for a fix, once). More retries rarely help; if the
second answer is still wrong, the prompt or schema needs work.

## Refusals and empty answers

A model can decline (Anthropic `stop_reason == "refusal"`; OpenAI returns a refusal item instead of your JSON).
`llm.py` reports both as `stop_reason == "refusal"`. Treat it as its own outcome: log it, show a polite message,
don't retry the same request in a loop.

## Common mistakes

- Parsing JSON out of prose with a regular expression. Ask for JSON only, with a schema.
- Building the schema by hand next to the Pydantic model, so the two drift apart.
- Retrying forever on invalid output. Retry once, then fail clearly.
- Asking for many free-text fields "in JSON" when you only need two values. Smaller schemas are faster and more reliable.
- Forgetting enums. If a field has five possible values, say so in the schema (`Literal[...]` in Pydantic).

## Interview questions

**1. How do you make an LLM return data your code can trust?**
Define a Pydantic model, send its JSON schema with the provider's structured-output option, validate the reply,
check the stop reason, and retry once with the validation error.

**2. What's the difference between JSON mode and structured outputs?**
JSON mode guarantees syntactically valid JSON. Structured outputs constrain generation to your schema, so keys,
types and enums match.

**3. Why make optional fields nullable instead of leaving them out?**
Strict modes require every property to be present. Nullable keeps the field optional in meaning ("unknown") while
the shape stays fixed, which is easier for code too.

**4. What can still go wrong with strict structured outputs?**
Cut-off replies at the token limit, refusals, values that are valid but wrong (a made-up email), and rules the
provider doesn't enforce, like numeric ranges.

**5. How would you extract structured data with a local model that doesn't support schemas?**
Put the schema and an example in the prompt, ask for JSON only, validate with Pydantic, and retry once with the
error. Measure the failure rate on a test set.

## Predict the output

```python
from pydantic import BaseModel, Field, ValidationError

class Item(BaseModel):
    name: str
    qty: int = Field(ge=1)

print(Item.model_validate_json('{"name": "pen", "qty": "3"}').qty)
try:
    Item.model_validate_json('{"name": "pen", "qty": 0}')
except ValidationError as e:
    print(e.error_count(), e.errors()[0]["loc"])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
1 ('qty',)
```

Pydantic converts the string `"3"` to the int 3 (lax mode). `0` breaks the `ge=1` rule, so there is one error, at
the `qty` field.
