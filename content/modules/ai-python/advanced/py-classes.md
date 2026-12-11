# Classes and dataclasses: objects that hold state

## 5-minute revision card

**Key rules**

- `class Conversation:` then `def __init__(self, system):` sets up each new object. `self` is the object itself.
- Methods are functions inside the class whose first parameter is `self`.
- `__repr__` controls how the object prints in the REPL and in lists. Always write one (or use a dataclass).
- `@property` makes a method read like an attribute: `chat.turns` instead of `chat.turns()`.
- `@dataclass` writes `__init__`, `__repr__` and `__eq__` for you from type-annotated fields.

**3 gotchas**

- A list defined at class level (`messages = []`) is shared by **every** object. Create it in `__init__`.
- Forgetting `self.` inside methods: `count += 1` is a local variable, `self.count += 1` is the object's.
- In a dataclass, a list default must be `field(default_factory=list)`; `= []` raises `ValueError`.

**3 interview one-liners**

- *What is `self`?* The instance the method was called on; `chat.add(x)` is `Conversation.add(chat, x)`.
- *`@classmethod` vs `@staticmethod`?* A classmethod gets the class (`cls`) and is used for alternative constructors; a staticmethod gets nothing extra.
- *Composition or inheritance?* Prefer composition ("has a"); inherit only for a true "is a" relationship.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A class is a **cookie cutter**; each object is a **cookie**. The cutter defines the shape (which attributes and
methods exist); every cookie has its own icing (its own attribute values). `__init__` is the moment the cookie
is cut and decorated.

Use a class when some **data and the functions that change it belong together**, like a conversation and the
method that adds a message to it. If you only have functions, or only have data, you may not need a class.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `class Chat { constructor(s) { this.s = s } }` | `class Chat:` / `def __init__(self, s): self.s = s` |
| `this.x` | `self.x` (always written out) |
| `get turns() {}` | `@property` / `def turns(self):` |
| `static from(obj) {}` | `@classmethod` / `def from_dict(cls, obj):` |
| `class Pro extends Chat` / `super(s)` | `class Pro(Chat):` / `super().__init__(s)` |
| `#private` fields | `_private` by convention (not enforced) |
| `toString()` | `__str__` / `__repr__` |

## A first class

```python
class Conversation:
    def __init__(self, system=None):
        self.messages = []                       # each object gets its own list
        if system:
            self.add("system", system)

    def add(self, role, content):
        if role not in ("system", "user", "assistant"):
            raise ValueError(f"unknown role: {role}")
        self.messages.append({"role": role, "content": content})
        return self                              # lets you chain: chat.add(...).add(...)

    @property
    def turns(self):
        return sum(1 for m in self.messages if m["role"] == "user")

    def __len__(self):
        return len(self.messages)

    def __repr__(self):
        return f"Conversation({len(self)} messages, {self.turns} user turns)"


chat = Conversation("You are concise.")
chat.add("user", "Hi").add("assistant", "Hello!")
print(chat, len(chat), chat.turns)
```

Methods whose names start and end with two underscores ("dunder" methods) let your object work with
built-ins: `__len__` for `len()`, `__eq__` for `==`, `__iter__` for `for` loops, `__repr__` for printing.

## Class attributes vs instance attributes

```python
class Client:
    default_model = "small"       # class attribute: shared, good for constants

    def __init__(self, model=None):
        self.model = model or Client.default_model     # instance attribute: per object

a, b = Client(), Client("large")
print(a.model, b.model)           # small large
```

Keep **mutable** things (lists, dicts) out of class attributes; that's the class-level version of the mutable
default trap.

## classmethod, staticmethod and inheritance

```python
class Message:
    def __init__(self, role, content):
        self.role, self.content = role, content

    @classmethod
    def from_dict(cls, data):                 # alternative constructor
        return cls(data["role"], data["content"])

    @staticmethod
    def is_valid_role(role):                  # a plain helper that lives here for tidiness
        return role in ("system", "user", "assistant")

    def __repr__(self):
        return f"Message({self.role!r}, {self.content!r})"


class ToolMessage(Message):
    def __init__(self, content, tool_name):
        super().__init__("tool", content)      # run the parent's setup first
        self.tool_name = tool_name


print(Message.from_dict({"role": "user", "content": "hi"}))
print(ToolMessage("72F", "weather").role)
```

## Dataclasses: classes for data

Most classes in AI apps are mainly **records**: a document, a chunk, a search hit, a config. `@dataclass`
removes the boilerplate:

```python
from dataclasses import dataclass, field

@dataclass
class Chunk:
    doc_id: str
    text: str
    score: float = 0.0
    tags: list[str] = field(default_factory=list)   # a fresh list per object

    @property
    def preview(self):
        return self.text[:30] + ("..." if len(self.text) > 30 else "")

a = Chunk("doc1", "Vectors are lists of numbers that capture meaning.")
b = Chunk("doc1", "Vectors are lists of numbers that capture meaning.")
print(a)            # Chunk(doc_id='doc1', text='Vectors are ...', score=0.0, tags=[])
print(a == b)       # True: dataclasses compare field by field
print(a.preview)
```

`@dataclass(frozen=True)` makes objects read-only (and hashable, so they can go in sets). Pydantic models,
which you'll meet with FastAPI, look like dataclasses but also **validate** data at runtime.

## Worked example: a token budget

```python
class TokenBudget:
    def __init__(self, limit):
        if limit <= 0:
            raise ValueError("limit must be positive")
        self.limit = limit
        self.used = 0

    @property
    def remaining(self):
        return self.limit - self.used

    def spend(self, tokens):
        if tokens > self.remaining:
            raise ValueError(f"need {tokens} tokens, only {self.remaining} left")
        self.used += tokens

    def __repr__(self):
        return f"TokenBudget(used={self.used}, limit={self.limit})"

budget = TokenBudget(1000)
budget.spend(300)
print(budget, budget.remaining)        # TokenBudget(used=300, limit=1000) 700
```

`remaining` is a property because it's **computed** from other fields; storing it separately would let it get
out of sync. The class keeps its own rule ("never spend more than you have") in one place.

## Common mistakes

- Mutable class attributes shared by all objects.
- Forgetting `self` as the first parameter, then getting "takes 1 positional argument but 2 were given".
- Deep inheritance trees. Two levels is usually plenty; pass helper objects in instead.
- Classes with one method and no state. That's a function.
- Getters and setters for every attribute. Use plain attributes, and `@property` only when you need logic.

## Interview questions

**1. What is `self` in Python?**
The instance a method was called on. Python passes it automatically: `obj.method(x)` becomes `Class.method(obj, x)`.

**2. What does `@dataclass` generate?**
`__init__`, `__repr__` and `__eq__` from the annotated fields, and optionally ordering, immutability (`frozen=True`) and `__hash__`.

**3. When would you use `@property`?**
For a value computed from other attributes, or to add validation later without changing how callers access it.

**4. What's the difference between `__str__` and `__repr__`?**
`__repr__` is for developers (unambiguous, ideally looks like code to recreate the object) and is used in the REPL and inside containers; `__str__` is for end users and is used by `print`. If only `__repr__` exists, `print` uses it.

**5. Why prefer composition over inheritance?**
Objects built from smaller parts are easier to change and test; inheritance ties a child to all of its parent's details.

## Predict the output

```python
class Bag:
    items = []

    def __init__(self, name):
        self.name = name

    def add(self, thing):
        self.items.append(thing)


a, b = Bag("a"), Bag("b")
a.add(1)
b.add(2)
print(a.items, b.items, a.items is b.items)
b.items = ["fresh"]
print(a.items, b.items, Bag.items)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[1, 2] [1, 2] True
[1, 2] ['fresh'] [1, 2]
```

`items` lives on the class, so both bags append to the same list. Assigning `b.items = [...]` creates a new
**instance** attribute on `b` that hides the class one; `a` and `Bag` still see the shared list.
