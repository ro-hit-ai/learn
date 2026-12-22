# Dicts and sets: lookups, counting and grouping

## 5-minute revision card

**Key rules**

- A dict maps keys to values: `user = {"name": "Asha", "age": 31}`. Keys keep insertion order.
- `d[key]` raises `KeyError` if missing; `d.get(key, default)` doesn't.
- Loop with `for key, value in d.items():`.
- A set holds unique items with fast `in`: `seen = set()`. Set maths: `a | b`, `a & b`, `a - b`.
- `collections.Counter` counts; `collections.defaultdict(list)` groups.

**3 gotchas**

- `{}` is an empty **dict**. An empty set is `set()`.
- Keys must be hashable (str, int, tuple of those). Lists can't be keys.
- Changing a dict's size while looping over it raises `RuntimeError`.

**3 interview one-liners**

- *Dict lookup cost?* Average O(1), thanks to hashing.
- *Merge dicts?* `merged = a | b` (right side wins).
- *Remove duplicates keeping order?* `list(dict.fromkeys(items))`.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A dict is a **coat check**: you hand over a ticket (the key) and instantly get your coat (the value) back,
no matter how many coats are stored. A set is the same coat check **without coats**: it only remembers which
tickets exist.

JSON objects from APIs become dicts in Python, so you'll read dicts constantly in AI work: API responses,
tool-call arguments, model settings.

## Dicts

```python
user = {"name": "Asha", "age": 31}
user["city"] = "Pune"              # add or replace
print(user["name"], user.get("email"), user.get("email", "n/a"))
print("age" in user)               # checks keys
del user["age"]
for key, value in user.items():
    print(key, value)
settings = {"temperature": 0.2} | {"max_tokens": 500}   # merge
```

`keys()`, `values()` and `items()` are live views of the dict.

## Counting and grouping

```python
from collections import Counter, defaultdict

words = "the cat and the hat".split()
counts = Counter(words)
print(counts["the"], counts.most_common(1))   # 2 [('the', 2)]

by_length = defaultdict(list)
for w in words:
    by_length[len(w)].append(w)               # no "if key not in" dance
print(dict(by_length))
```

Without them: `counts[w] = counts.get(w, 0) + 1` and `groups.setdefault(key, []).append(item)`.

## Sets

```python
tags_a = {"python", "ai", "api"}
tags_b = {"ai", "web"}
print(tags_a & tags_b)   # {'ai'}            in both
print(tags_a | tags_b)   # all five            union
print(tags_a - tags_b)   # in a, not in b
seen = set()
seen.add("x")
print("x" in seen)       # fast, even for a million items
```

Sets have no order. Sort them when you need stable output: `sorted(tags_a & tags_b)`.

## Nested data

```python
response = {"choices": [{"message": {"role": "assistant", "content": "Hi!"}}]}
print(response["choices"][0]["message"]["content"])
```

That's the shape of many LLM API responses. Read it from the outside in.

## Worked example: deduplicate documents by id

```python
def unique_by_id(docs):
    seen = set()
    out = []
    for doc in docs:
        if doc["id"] in seen:
            continue
        seen.add(doc["id"])
        out.append(doc)
    return out

docs = [{"id": 1, "t": "a"}, {"id": 2, "t": "b"}, {"id": 1, "t": "a again"}]
print([d["t"] for d in unique_by_id(docs)])   # ['a', 'b']
```

The set makes each check O(1); with a list it would be O(n) per check.

## Why it works this way

**How can a lookup take the same time for ten items and ten million?** Python doesn't search. It calculates. `hash(key)` turns the key
into a number, the number says which slot to look in, and the value is there. A list has no such number, so `x in items` has to compare
one item after the other.

**Why must keys be unchangeable?** If a key could change, its hash would change too. Python would look in a different slot and not find a
value that's really there. So lists are refused, straight away and with a clear error, and tuples of fixed values are fine.

**Why do two different keys sometimes count as the same?** A key is found by hash **and** `==`. Since `1 == 1.0 == True`, they're one key:

```python
d = {1: "int"}
d[1.0] = "float"
d[True] = "bool"
print(d)        # {1: 'bool'}: the first key stays, the last value wins
```

That can bite you with JSON: JSON keys are always text, so `{1: "a"}` comes back from a file as `{"1": "a"}`, and those are **not** equal.

**Why does the order of a set change between runs?** The slot of a string depends on a random number that Python picks at the start, for
security. So never write a test that depends on the order of a set of strings. It passes today and fails tomorrow. Sort it first.
Dicts are different: they remember the order in which keys were added.

**What does the speed cost?** Memory. A set needs several times as much as a list with the same items. For one single check on
a short list, a list is fine. Build a set when you'll ask many times.

## Hints for the harder exercise

`diff_pages` is the heart of every job that keeps a search index up to date (module D).

- `old.keys() & new.keys()` works directly: the keys of a dict behave like a set.
- First work out who's added and who's deleted. Then look for moves between those two groups only.
- Go through the deleted ids in sorted order. For each, find the first added id, also in sorted order, with the same hash.
- After you've matched a pair, take both out of their groups, so no page is counted twice.

## Common mistakes

- `d[key]` on a key that might be missing. Use `get` or check with `in`.
- Using a list for "have I seen this?" checks on big data.
- Expecting a set to keep order.
- Writing `{}` for an empty set.
- Mutating a dict while iterating. Loop over `list(d.items())` if you must delete.

## Interview questions

**1. How does a dict find a value so fast?**
It hashes the key to find a slot directly, so lookups are O(1) on average.

**2. What can be a dict key?**
Any hashable object: str, int, float, bool, None, and tuples containing only hashable items.

**3. Counter vs defaultdict?**
`Counter` is a dict for counts with helpers like `most_common`. `defaultdict(factory)` creates a default value for missing keys, for example a list when grouping.

**4. How do you remove duplicates from a list?**
`list(set(items))` if order doesn't matter, `list(dict.fromkeys(items))` to keep the first-seen order.

**5. How do you merge two dicts?**
`a | b` (Python 3.9+) or `{**a, **b}`; on clashes, the right side wins.

## Predict the output

```python
d = {"a": 1}
print(d.get("b"), d.get("b", 0))
s = {3, 1, 2, 1}
print(len(s), 2 in s)
d["a"] += 1
d.setdefault("b", []).append("x")
print(d)
print(type({}).__name__)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
None 0
3 True
{'a': 2, 'b': ['x']}
dict
```

`get` returns `None` (or your default) for a missing key. The duplicate 1 disappears from the set.
`setdefault` creates the list the first time. And `{}` is a dict, not a set.
