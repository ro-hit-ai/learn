# Functions: parameters, defaults, *args, **kwargs and scope

## 5-minute revision card

**Key rules**

- `def name(params):` then an indented body. No `return` means the function returns `None`.
- Defaults: `def greet(name, greeting="Hello")`. Parameters with defaults come after those without.
- Everything after a bare `*` is **keyword-only**: `def ask(q, *, model="small")` must be called as `ask("hi", model="big")`.
- `*args` collects extra positional arguments into a tuple; `**kwargs` collects extra keyword arguments into a dict.
- Functions are values: you can store them in a list, pass them in, and return them.

**3 gotchas**

- A default like `history=[]` is created **once**, when `def` runs, and then shared by every call. Use `None` and create the list inside.
- Assigning to a name inside a function makes it local. Reading a global is fine; reassigning it needs `global` (and usually a redesign).
- `print` inside a function is not the same as `return`. Callers can only use what you return.

**3 interview one-liners**

- *What is `*args`?* A tuple of the extra positional arguments a caller passed.
- *What is a closure?* An inner function that remembers variables from the function that created it.
- *Why `None` as a default?* Mutable defaults are shared between calls; `None` lets you build a fresh object each time.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A function is a **recipe card**. The parameters are the blanks ("___ grams of flour"), the arguments are
what you fill in when you cook, and `return` is the dish you hand back. Default values are blanks that are
pre-filled in pencil: you can overwrite them, but if you don't, the pencilled value is used.

The trap: a default value is written on the card **once**. If that value is a bowl (a list or dict) and one
cook puts food in it, the next cook finds the food still there.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `function add(a, b = 1) { return a + b }` | `def add(a, b=1): return a + b` |
| `(...nums) => {}` | `def f(*nums):` |
| `({ model, temperature }) => {}` | `def f(*, model, temperature):` (keyword-only) |
| `x => x * 2` | `lambda x: x * 2` (one expression only) |
| Default objects are created on every call | Default objects are created **once** |

That last row is the big one. JavaScript re-evaluates `= []` on every call; Python does not.

## Parameters and arguments

```python
def make_prompt(question, context="", *, style="short", max_words=50):
    """Build a prompt for a model. Docstrings describe what the function does."""
    parts = [f"Answer in a {style} way, at most {max_words} words."]
    if context:
        parts.append("Context: " + context)
    parts.append("Question: " + question)
    return "\n".join(parts)

print(make_prompt("What is RAG?"))
print(make_prompt("What is RAG?", "Notes about retrieval", style="detailed", max_words=120))
```

- `question` is required. `context` has a default.
- `style` and `max_words` sit after `*`, so they **must** be named. That stops mistakes like
  `make_prompt("q", "ctx", "detailed", 120)` where nobody can tell what `120` means.
- Call with names whenever a function has more than two or three arguments. LLM SDKs work this way:
  `client.chat(model=..., messages=..., temperature=...)`.

## *args and **kwargs

```python
def total(*numbers, start=0):
    return start + sum(numbers)

print(total(1, 2, 3))            # numbers == (1, 2, 3)
print(total(1, 2, start=10))

def describe(**settings):
    return ", ".join(f"{k}={v}" for k, v in sorted(settings.items()))

print(describe(temperature=0.2, model="small"))
```

The `*` and `**` also work the other way, to **spread** values into a call:

```python
nums = [4, 5, 6]
options = {"start": 100}
print(total(*nums, **options))    # same as total(4, 5, 6, start=100)
```

You'll see `**kwargs` a lot in wrappers that pass settings through to another function.

## The mutable default trap

```python
def add_message(text, history=[]):     # BUG: one shared list
    history.append(text)
    return history

print(add_message("hi"))     # ['hi']
print(add_message("bye"))    # ['hi', 'bye']  <- leaked from the first call

def add_message_fixed(text, history=None):
    if history is None:
        history = []
    history.append(text)
    return history
```

In a chatbot, the buggy version would leak one user's conversation into another user's. This is a classic
interview question for exactly that reason.

## Scope: LEGB

When Python looks up a name, it checks **L**ocal, then **E**nclosing functions, then **G**lobal (the module),
then **B**uilt-ins (`len`, `print`, ...).

```python
model = "small"            # global

def show():
    print(model)           # reads the global: fine

def change():
    model = "big"          # creates a NEW local; the global is untouched
    return model

show(); print(change(), model)   # small / big small
```

Don't name your variables `list`, `dict`, `str`, `input` or `id`: you would hide the built-in for the rest of that scope.

## Functions as values and closures

```python
def make_limiter(max_chars):
    def limit(text):                  # remembers max_chars: a closure
        return text[:max_chars]
    return limit

tweet = make_limiter(280)
print(len(tweet("x" * 1000)))     # 280

steps = [str.strip, str.lower, make_limiter(5)]
text = "  HELLO WORLD "
for step in steps:
    text = step(text)
print(text)                       # hello
```

A list of functions applied in order is a tiny **pipeline**, the same idea as text clean-up before you send
something to a model. To change an enclosing variable (not just read it) inside a closure, declare it
`nonlocal`.

`lambda` makes a one-expression function, handy as a sort key: `sorted(docs, key=lambda d: d["score"], reverse=True)`.

## Worked example: a reusable text cleaner

```python
def clean(text, *, lower=True, max_chars=None, extra_steps=()):
    text = " ".join(text.split())            # collapse all whitespace
    if lower:
        text = text.lower()
    for step in extra_steps:
        text = step(text)
    if max_chars is not None:
        text = text[:max_chars]
    return text

print(clean("  Hello \n  World  "))                        # hello world
print(clean("Hello World", lower=False, max_chars=5))      # Hello
print(clean("a-b-c", extra_steps=[lambda t: t.replace("-", " ")]))   # a b c
```

Why it's built this way:

- Keyword-only options make each call readable.
- `max_chars=None` means "no limit", which is clearer than a magic number like `-1`.
- `extra_steps=()` uses a tuple, which can't be changed, so the shared-default trap can't happen.

## Common mistakes

- Using `[]` or `{}` as a default value.
- Printing instead of returning, then wondering why the caller gets `None`.
- Positional calls with many arguments (`f(1, 0.2, True, 50)`); use keywords.
- Shadowing built-ins: `list = [1, 2]`, then `list("abc")` fails with `TypeError`.
- Writing long `lambda`s. If it needs a name or more than one expression, use `def`.

## Interview questions

**1. Explain the mutable default argument problem.**
Default values are evaluated once when the function is defined. A list or dict default is shared by every call, so changes made in one call show up in the next. Use `None` and create the object inside.

**2. What do `*args` and `**kwargs` do?**
In a definition they collect extra positional arguments into a tuple and extra keyword arguments into a dict. In a call they spread a sequence or a dict into arguments.

**3. What is a keyword-only argument and why use one?**
A parameter after `*` (or after `*args`) that can only be passed by name. It makes calls self-explaining and lets you add or reorder options later without breaking callers.

**4. What is a closure?**
An inner function that keeps access to variables of the enclosing function after that function has returned, like `limit` remembering `max_chars`.

**5. What does LEGB mean?**
The order Python searches for a name: Local, Enclosing, Global, Built-in.

## Predict the output

```python
def add(item, bag=[]):
    bag.append(item)
    return bag

print(add(1))
print(add(2))
print(add(3, []))
print(add(4))

def f(a, *rest, flag=False, **extra):
    return a, rest, flag, extra

print(f(1, 2, 3, flag=True, mode="x"))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[1]
[1, 2]
[3]
[1, 2, 4]
(1, (2, 3), True, {'mode': 'x'})
```

The default list is shared, so it keeps growing. `add(3, [])` uses a brand-new list you passed in, and the
shared one is untouched, so `add(4)` continues from `[1, 2]`. In `f`, extra positionals go to `rest`
(a tuple) and unknown keywords to `extra` (a dict).
