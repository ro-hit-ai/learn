# Comprehensions and generator expressions

## 5-minute revision card

**Key rules**

- List: `[expr for x in items if cond]`. Dict: `{k: v for ...}`. Set: `{expr for ...}`.
- Generator expression: `(expr for x in items)`. Lazy: it makes values one at a time.
- Pass a generator straight to a function: `sum(len(w) for w in words)`.
- `any(...)` and `all(...)` stop early.
- If it needs more than one `if` or nested loops plus logic, write a normal loop.

**3 gotchas**

- A generator can only be read **once**.
- `[x if cond else y for x in items]` (transform) is different from `[x for x in items if cond]` (filter).
- Comprehensions are for building values, not for side effects like printing.

**3 interview one-liners**

- *List comprehension vs generator expression?* The list is built now in memory; the generator yields lazily.
- *Why prefer comprehensions?* Shorter, clearer intent, usually faster than `append` in a loop.
- *Nested comprehension order?* Same order as nested for loops, outer first.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A comprehension is a **recipe card for a new collection**: "for each item, maybe keep it, then turn it into this".
A generator expression is the same recipe, but the kitchen only cooks **one plate when you ask for it**.

In JavaScript you'd write `items.filter(...).map(...)`. In Python, one comprehension does both.

## List, dict and set comprehensions

```python
nums = [1, 2, 3, 4, 5, 6]
evens_squared = [n * n for n in nums if n % 2 == 0]       # [4, 16, 36]
labels = ["even" if n % 2 == 0 else "odd" for n in nums]   # transform every item
lengths = {w: len(w) for w in ["ai", "python"]}          # {'ai': 2, 'python': 6}
first_letters = {w[0] for w in ["apple", "avocado", "kiwi"]}  # {'a', 'k'}
pairs = [(x, y) for x in range(2) for y in "ab"]           # outer loop first
```

## Generator expressions

```python
words = ["retrieval", "augmented", "generation"]
total = sum(len(w) for w in words)          # no extra brackets needed
has_long = any(len(w) > 8 for w in words)   # stops at the first True
longest = max(words, key=len)
```

A generator uses almost no memory, so `sum(x * x for x in range(10_000_000))` is fine where a list would hold
ten million numbers.

## When not to use one

```python
rows = [{"name": "asha", "active": True}, {"name": "", "active": True}, {"name": "ravi", "active": False}]
banned = {"spam"}

# Hard to read: two conditions, a lookup and a fallback
out = [d["name"].title() for d in rows if d.get("active") and d.get("name") and d["name"] not in banned]

# Clearer:
out = []
for d in rows:
    name = d.get("name")
    if not d.get("active") or not name or name in banned:
        continue
    out.append(name.title())
```

## Worked example: count tokens roughly

A rough rule for English is about 0.75 words per token. To estimate the tokens in a chat history:

```python
messages = [
    {"role": "system", "content": "You are helpful."},
    {"role": "user", "content": "Summarise this article in three bullet points please"},
]
words = sum(len(m["content"].split()) for m in messages)
print(words, round(words / 0.75))   # 11 15
```

Real token counts come from the model's tokenizer (module C). The pattern is the same: one generator, one `sum`.

## Why it works this way

**Why can a generator be read only once?** It doesn't hold any values. It holds a place in the recipe: "I'm here, ask me for the next
one". When it reaches the end, there's no way back. A list is the opposite: all the values are there, and so is the memory they need.

**"Lazy" also means "later".** The work happens when you read the values, not when you write the expression:

```python
rate = 2
prices = (n * rate for n in [10, 20])
rate = 100
print(list(prices))     # [1000, 2000]: rate is read now, not above
```

So a mistake inside a generator shows up far away from the line that caused it. If you see a strange error at `sum(...)`,
look at the generator that feeds it.

**When is lazy better?** When you may stop early, or when the data doesn't fit in memory. `any(is_bad(d) for d in docs)` stops at the first
bad document. If `is_bad` is a paid model call, then `any([is_bad(d) for d in docs])`, with square brackets, pays for all of them. Two
characters, a different bill.

**When is a list better?** When you need the values twice, need `len()`, or want to see them while you look for a bug.

**Why are comprehensions often faster than `append`?** Python doesn't have to look up and call `out.append` for every item. That's a
nice extra, not the reason. The reason is that a reader sees at once: "this builds a list, and does nothing else".

## Hints for the harder exercise

In `first_errors`, the lines may come from a huge log file, so reading one line too many counts as a mistake.

- Build it in stages, each a generator: split the lines, keep the good ones, turn them into dicts.
- `line.split("|", 2)` splits at most twice, so a `|` inside the message survives.
- `itertools.islice(gen, n)` takes the first `n` values and then stops asking.
- `len(parts) == 3` needs a list, and `split` gives you one.

## Common mistakes

- Reusing an exhausted generator and getting 0 or an empty result.
- Putting `if/else` in the wrong place: a filter `if` goes at the end, a choice `x if c else y` goes at the front.
- Building a big list just to pass it to `sum` or `any`.
- Deeply nested comprehensions nobody can read.

## Interview questions

**1. Rewrite `list(map(lambda x: x * 2, filter(lambda x: x > 0, nums)))` as a comprehension.**
`[x * 2 for x in nums if x > 0]`.

**2. What's the difference between `[...]` and `(...)` around a comprehension?**
Brackets build a list now; parentheses create a lazy generator.

**3. Can a generator be reused?**
No. Once it's exhausted it yields nothing; create a new one.

**4. How do you build a dict from two lists?**
`dict(zip(keys, values))` or `{k: v for k, v in zip(keys, values)}`.

**5. Why do `any` and `all` work well with generators?**
They short-circuit, so with a generator they stop computing as soon as the answer is known.

## Predict the output

```python
nums = [1, 2, 3, 4]
print([n * n for n in nums if n % 2])
print({n % 3 for n in nums})
gen = (n for n in nums)
print(sum(gen), sum(gen))
print([n if n > 2 else 0 for n in nums])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[1, 9]
{0, 1, 2}
10 0
[0, 0, 3, 4]
```

`n % 2` is truthy for odd numbers, so only 1 and 3 are squared. The set keeps the three different
remainders. The generator is used up by the first `sum`, so the second gets nothing. The last line transforms
every item instead of filtering.
