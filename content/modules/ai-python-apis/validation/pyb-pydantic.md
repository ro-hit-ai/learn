# Pydantic: validate data with models

## 5-minute revision card

**Key rules**

- `class User(BaseModel): name: str; age: int = 0` declares fields with type hints; Pydantic **checks them at runtime**.
- `User(name="Asha", age="31")` works: in the default (lax) mode Pydantic converts `"31"` to `31` when it's safe.
- Bad data raises `ValidationError`, which lists **every** problem with its location.
- `Field(min_length=1)`, `Field(ge=0, le=2)`, `Field(default_factory=list)` add rules and safe defaults.
- `model_validate(dict)`, `model_validate_json(text)` in; `model_dump()`, `model_dump_json()`, `model_json_schema()` out.

**3 gotchas**

- Type hints alone do nothing in plain classes. Only Pydantic models (and FastAPI) enforce them.
- Extra keys are **ignored** by default. Use `model_config = ConfigDict(extra="forbid")` to reject them.
- A validator must `return` the value. Forgetting it sets the field to `None`.

**3 interview one-liners**

- *Pydantic vs dataclass?* A dataclass stores data; a Pydantic model also validates and converts it.
- *Where do you validate?* At the edges: incoming requests, files, environment, and LLM outputs.
- *Why JSON Schema?* It describes your model in a standard format that APIs, docs and LLM structured-output features understand.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A Pydantic model is a **customs desk** at your program's border. Everything arriving from outside (a request body,
a config file, a model's JSON reply) has to show papers. Good papers get stamped and converted to the right
types; bad papers are turned back with a list of exactly what's wrong. Inside the border, your code can trust the data.

LLM outputs are the least trustworthy visitors of all: the model may return a string where you wanted a number,
miss a field or add chatter around the JSON. Pydantic is how you check them.

## Coming from JavaScript / TypeScript

| TypeScript + zod | Python + Pydantic |
|---|---|
| `z.object({ name: z.string().min(1) })` | `class X(BaseModel): name: str = Field(min_length=1)` |
| `schema.parse(data)` | `X.model_validate(data)` |
| `schema.safeParse(data)` | `try: ... except ValidationError as e:` |
| `z.infer<typeof schema>` | The model class **is** the type |
| `z.enum(["a", "b"])` | `Literal["a", "b"]` |
| `zod-to-json-schema` | `X.model_json_schema()` |

(This app's own server validates requests with zod. Pydantic plays the same role in Python.)

## Your first model

```python
from pydantic import BaseModel, Field, ValidationError

class Product(BaseModel):
    name: str = Field(min_length=1)
    price: float = Field(gt=0)
    tags: list[str] = Field(default_factory=list)
    in_stock: bool = True

p = Product(name="Keyboard", price="49.90")     # "49.90" is converted to 49.9
print(p)
print(p.price + 1)

try:
    Product(name="", price=-5)
except ValidationError as e:
    for err in e.errors():
        print(err["loc"], err["msg"])
```

`e.errors()` is a list of dicts: where (`loc`), what (`msg`, `type`) and the bad `input`. Both problems are
reported at once, which makes for good error messages to API users.

## Nested models, Literal and optional fields

```python
from typing import Literal

class Message(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str

class ChatRequest(BaseModel):
    model: str = "small"
    messages: list[Message] = Field(min_length=1)
    temperature: float = Field(0.7, ge=0, le=2)
    max_tokens: int | None = None

req = ChatRequest.model_validate({"messages": [{"role": "user", "content": "Hi"}]})
print(req.messages[0].role, req.temperature, req.max_tokens)
```

Nested dicts become nested models automatically, and each one is validated.

## Custom validators

```python
from pydantic import field_validator, model_validator

class Signup(BaseModel):
    email: str
    password: str
    password_again: str

    @field_validator("email")
    @classmethod
    def normalise_email(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value:
            raise ValueError("must contain @")
        return value                    # always return the (cleaned) value

    @model_validator(mode="after")
    def passwords_match(self):
        if self.password != self.password_again:
            raise ValueError("passwords don't match")
        return self
```

`field_validator` checks one field; `model_validator(mode="after")` sees the whole, already-typed object for rules
that involve several fields. Raise `ValueError` with a clear message and Pydantic adds it to the `ValidationError`.

## In and out

```python
req = ChatRequest.model_validate_json('{"messages": [{"role": "user", "content": "Hi"}], "temperature": 0.2}')
print(req.model_dump())                     # plain dict, ready for an API call
print(req.model_dump_json(exclude_none=True))
print(list(ChatRequest.model_json_schema()["properties"]))
```

`model_json_schema()` is the bridge to LLMs: in module C you'll hand this schema to a model and ask it to reply
with JSON that fits, then parse the reply with `model_validate_json`.

## Strictness and extra fields

```python
from pydantic import ConfigDict

class StrictSettings(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    retries: int
```

`strict=True` refuses `"3"` for an `int`; `extra="forbid"` refuses unknown keys, which catches typos like
`temprature`. Use them for config you control; keep the default lax mode for messy outside data you want to repair.

## Worked example: check an LLM's JSON reply

```python
import json
from pydantic import BaseModel, Field, ValidationError

class Sentiment(BaseModel):
    label: Literal["positive", "negative", "neutral"]
    confidence: float = Field(ge=0, le=1)
    reasons: list[str] = Field(default_factory=list, max_length=3)

replies = [
    '{"label": "positive", "confidence": 0.92, "reasons": ["loves it"]}',
    '{"label": "happy", "confidence": 1.4}',
    'Sure! Here is the JSON you asked for...',
]
for raw in replies:
    try:
        print("ok:", Sentiment.model_validate_json(raw))
    except ValidationError as e:
        print("rejected:", [f"{'.'.join(map(str, x['loc'])) or 'reply'}: {x['msg']}" for x in e.errors()])
```

The first reply passes. The second has two problems (an unknown label, a confidence over 1), both reported. The
third isn't JSON at all, which `model_validate_json` also reports as a `ValidationError`. In production you'd
send those messages back to the model and ask it to fix its answer, once or twice at most.

## Common mistakes

- Mutable defaults like `tags: list[str] = []`. Pydantic copies them so it's safe, but `Field(default_factory=list)` says what you mean.
- Catching `ValidationError` and returning a vague "invalid input". Pass `e.errors()` on; it's already precise.
- Forgetting `@classmethod` under `@field_validator`.
- Validating the same data again and again deep inside the program. Validate once, at the edge.
- Trusting LLM JSON without validation.

## Interview questions

**1. What does Pydantic do that type hints alone don't?**
It checks and converts data at runtime against the hints and constraints, and raises a detailed `ValidationError` when the data doesn't fit.

**2. What's lax vs strict mode?**
Lax (default) converts compatible values such as `"5"` to `5`; strict mode rejects anything that isn't already the exact type.

**3. When do you use `field_validator` vs `model_validator`?**
`field_validator` for rules about one field (normalise an email); `model_validator` for rules across fields (two passwords match, start before end).

**4. How do you produce JSON from a model, and a schema?**
`model_dump_json()` for the data, `model_json_schema()` for the JSON Schema of the model class.

**5. How would you use Pydantic with LLM output?**
Ask the model for JSON matching the model's schema, parse with `model_validate_json`, and on `ValidationError` either retry with the error messages or fall back.

## Predict the output

```python
from pydantic import BaseModel

class Item(BaseModel):
    id: int
    price: float
    name: str = "unnamed"
    ok: bool = False

item = Item(id="7", price=3, ok="yes", colour="red")
print(item.id + 1, item.price, item.ok)
print(item.model_dump())
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
8 3.0 True
{'id': 7, 'price': 3.0, 'name': 'unnamed', 'ok': True}
```

In lax mode `"7"` becomes `7`, `3` becomes `3.0`, and `"yes"` is accepted as `True`. The unknown `colour` key is
silently ignored, so it doesn't appear in the dump.
