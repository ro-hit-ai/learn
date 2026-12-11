# Type hints: list[str], X | None, TypedDict, Literal and Protocol

## 5-minute revision card

**Key rules**

- `def top(scores: list[float], n: int = 3) -> list[float]:` hints parameters and the return value.
- Built-in generics: `list[str]`, `dict[str, int]`, `tuple[int, int]`, `set[str]`.
- "Maybe missing" is `str | None`. Give it a default of `None` if the argument is optional.
- `TypedDict` describes a dict with known keys; `Literal["user", "assistant"]` limits a value to fixed choices.
- `Protocol` describes "any object that has these methods", which is perfect for swapping a real client with a fake one.

**3 gotchas**

- Python **doesn't enforce** hints when it runs. A checker (mypy, pyright, your editor) does, before you run.
- `list[int]` describes the type; it doesn't convert anything. For runtime validation use Pydantic (next module).
- `def f(x: list = [])` still has the mutable default bug; hints don't change behaviour.

**3 interview one-liners**

- *Why use type hints?* Earlier bug detection, better autocomplete, and code that documents itself.
- *`Optional[str]` vs `str | None`?* The same thing; the `|` form is the modern spelling (3.10+).
- *Protocol vs abstract base class?* A Protocol matches by shape (no inheritance needed); an ABC needs classes to subclass it.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

Type hints are **labels on boxes in a warehouse**: "fragile", "books only". The labels don't stop anyone from
putting a bowling ball in the books box. But an **inspector** (the type checker) walks the warehouse before
opening time and points at every box whose contents don't match its label. Your editor is that inspector,
working while you type.

This matters a lot in AI apps, where data flows through many layers: model replies, parsed JSON, retrieved chunks.
Hints make the shape of that data visible.

## Coming from TypeScript

| TypeScript | Python |
|---|---|
| `(s: string[]): number` | `def f(s: list[str]) -> int:` |
| `string \| null` | `str \| None` |
| `Record<string, number>` | `dict[str, int]` |
| `type Role = "user" \| "assistant"` | `Role = Literal["user", "assistant"]` |
| `interface Msg { role: Role; content: string }` | `class Msg(TypedDict): role: Role; content: str` |
| Structural typing for interfaces | `Protocol` |
| Checked at compile time, erased at runtime | Checked by a separate tool, ignored at runtime |

The big difference: TypeScript refuses to compile; Python runs anyway. The checker is a tool you choose to run.

## Annotating functions and variables

```python
def average(values: list[float]) -> float | None:
    if not values:
        return None
    return sum(values) / len(values)

def find(users: list[dict[str, str]], name: str) -> dict[str, str] | None:
    return next((u for u in users if u["name"] == name), None)

retries: int = 3
scores: dict[str, float] = {}
```

A return type of `float | None` tells callers "you must handle `None`". A checker will flag
`average([]) + 1` as a possible error.

## TypedDict and Literal

```python
from typing import Literal, TypedDict

Role = Literal["system", "user", "assistant"]

class Message(TypedDict):
    role: Role
    content: str

def user(content: str) -> Message:
    return {"role": "user", "content": content}

bad: Message = {"role": "robot", "content": "hi"}   # a checker flags "robot"; Python runs it anyway
```

`TypedDict` objects are ordinary dicts at runtime; the class only teaches the checker which keys exist.

## Callable and Protocol

```python
from collections.abc import Callable
from typing import Protocol

def apply(steps: list[Callable[[str], str]], text: str) -> str:
    for step in steps:
        text = step(text)
    return text

class ChatClient(Protocol):
    def complete(self, prompt: str) -> str: ...

class FakeClient:                    # doesn't inherit from anything
    def complete(self, prompt: str) -> str:
        return "fake answer to: " + prompt

def answer(client: ChatClient, question: str) -> str:
    return client.complete(question)

print(answer(FakeClient(), "What is RAG?"))
```

`FakeClient` matches `ChatClient` just because it has a `complete(str) -> str` method. That's how every LLM lab in
this course works: your code depends on the **shape** of a client, so tests pass a fake one and real runs pass a
real one, with no other changes.

## Checking hints

Hints are stored but not enforced:

```python
def double(x: int) -> int:
    return x * 2

print(double("ab"))      # abab: no error at runtime
```

To actually check them, use your editor (VS Code's Python extension shows problems as you type) or a
command-line checker such as **mypy** or **pyright** in your project's environment. Each is a few MB; install
them in a lab project when you want them. Start by hinting function signatures; local variables are usually
inferred.

## Worked example: hint a small retrieval function

```python
from dataclasses import dataclass

@dataclass
class Hit:
    doc_id: str
    score: float

def top_hits(hits: list[Hit], k: int = 3, min_score: float = 0.0) -> list[Hit]:
    good = [h for h in hits if h.score >= min_score]
    return sorted(good, key=lambda h: h.score, reverse=True)[:k]

hits = [Hit("a", 0.2), Hit("b", 0.9), Hit("c", 0.6)]
print([h.doc_id for h in top_hits(hits, k=2)])     # ['b', 'c']
```

Reading only the signature, you know what goes in, what comes out, and which settings exist. A checker would
stop `top_hits(hits, k="2")` before it ever runs.

## Common mistakes

- Believing hints validate data at runtime. They don't; use Pydantic or explicit checks at your program's edges.
- Using `Any` everywhere. It switches checking off for that value.
- Old spellings in new code: `List[str]`, `Optional[int]`. They work, but `list[str]` and `int | None` are current.
- Forgetting `| None` on a function that sometimes returns `None`.
- Hinting so precisely that the code becomes hard to read. Hint the public functions first.

## Interview questions

**1. Are type hints enforced at runtime?**
No. They're stored in `__annotations__` and used by checkers, editors and libraries like Pydantic and FastAPI, but plain Python ignores them when running.

**2. How do you hint "a list of strings or nothing"?**
`list[str] | None`, usually with `= None` as the default when it's an optional argument.

**3. When would you use TypedDict instead of a dataclass?**
When the data must stay a plain dict, for example JSON you send to or receive from an API, but you still want the keys checked.

**4. What is a Protocol and why is it useful for testing?**
A structural type: any object with the right methods matches, no inheritance needed. You can pass a fake client to code hinted with the Protocol and the checker is happy.

**5. Which tools check types in Python?**
mypy and pyright (also built into VS Code's Pylance) are the main checkers; FastAPI and Pydantic read hints to validate data at runtime.

## Predict the output

```python
from typing import TypedDict

class Point(TypedDict):
    x: int
    y: int

def double(n: int) -> int:
    return n * 2

p: Point = {"x": 1, "y": 2}
print(double("ha"), double(2.5))
print(type(p).__name__)
print(double.__annotations__)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
haha 5.0
dict
{'n': <class 'int'>, 'return': <class 'int'>}
```

Nothing stops a string or a float from going in: hints aren't enforced. A `TypedDict` value is a plain `dict`.
The hints themselves are kept in `__annotations__`, which is what tools like FastAPI read.
