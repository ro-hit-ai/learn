# Control flow: if, loops, range, enumerate, zip and match

## 5-minute revision card

**Key rules**

- Blocks are defined by **indentation** (4 spaces), not braces. A colon starts a block.
- `for x in items:` loops over any iterable. Use `range(n)` only when you need numbers.
- `enumerate(items)` gives `(index, item)`; `zip(a, b)` walks two sequences together.
- `break` leaves the loop; `continue` skips to the next pass.
- `match` compares a value against patterns; `case _:` is the default.

**3 gotchas**

- `range(1, 5)` is 1, 2, 3, 4. The end is excluded.
- `zip` stops at the shortest input. Use `zip(a, b, strict=True)` to make a length mismatch an error.
- A loop's `else` runs when the loop finished **without** `break`. It's not "if the list was empty".

**3 interview one-liners**

- *Pythonic index loop?* `for i, item in enumerate(items):`, not `range(len(items))`.
- *Ternary?* `value = a if condition else b`.
- *for/else?* The else block runs only if the loop didn't break, which is handy for searches.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A `for` loop in Python is a **conveyor belt**: the iterable puts items on the belt one at a time and your
block handles each. You don't manage a counter; you ask for one (`enumerate`) only when you need it.

## if / elif / else

```python
def label(temp):
    if temp < 0:
        return "freezing"
    elif temp < 20:
        return "cool"
    else:
        return "warm"

age = 20
status = "adult" if age >= 18 else "minor"   # conditional expression
```

Comparisons chain: `0 <= score <= 100` means `0 <= score and score <= 100`.

## for loops

```python
names = ["asha", "ben", "chen"]
for name in names:
    print(name.title())

for i, name in enumerate(names, start=1):
    print(i, name)            # 1 asha, 2 ben, 3 chen

ages = [31, 25, 40]
for name, age in zip(names, ages):
    print(f"{name} is {age}")

for n in range(0, 10, 3):      # 0 3 6 9
    print(n)
```

## while, break, continue

```python
attempts = 0
while attempts < 3:
    attempts += 1      # Python has no ++
    if attempts == 2:
        continue
    print("try", attempts)
```

## Searching with for/else

```python
def first_even(nums):
    for n in nums:
        if n % 2 == 0:
            print("found", n)
            break
    else:
        print("no even number")
```

## match / case

`match` is more than a switch: it can also unpack shapes.

```python
def describe(command):
    match command.split():
        case ["go", direction]:
            return f"moving {direction}"
        case ["quit" | "exit"]:
            return "bye"
        case []:
            return "say something"
        case _:
            return "unknown command"
```

Guards add a condition: `case n if n < 0:`.

## Worked example: retry with a limit

```python
def call_with_retries(call, max_tries=3):
    for attempt in range(1, max_tries + 1):
        ok = call(attempt)
        if ok:
            return f"succeeded on try {attempt}"
    return f"gave up after {max_tries} tries"

print(call_with_retries(lambda n: n == 2))   # succeeded on try 2
```

You'll write exactly this shape later for LLM API calls that hit rate limits.

## Why it works this way

**Why does `range` leave out the end?** Because then the pieces fit together. `range(0, 3)` and `range(3, 6)` cover 0 to 5 with no gap
and no overlap, and `stop - start` is the number of items. Slices follow the same rule. When you split documents into chunks later,
this is what keeps you from losing or repeating a line.

**Why is it dangerous to change a list while you loop over it?** The loop only remembers a position. Remove an item, and
everything after it moves one place to the left, so the next item is skipped:

```python
nums = [2, 4, 5, 6]
for n in nums:
    if n % 2 == 0:
        nums.remove(n)
print(nums)     # [4, 5]: 4 was never looked at
```

No error, just a wrong result. Build a new list instead.

**Why does a loop have an `else`?** Read it as "no break". A search has two endings, found and not found, and without `else` you need an
extra variable to remember which one happened.

**Why do the bounds come first?** Any loop that waits for something outside your control (a server, a model, a person) needs an
ending that **you** control. `for attempt in range(max_tries)` can't run for ever. `while not done` can. Prefer the first form when
the other side might never answer.

## Hints for the harder exercise

`run_loop` is a small version of the agent loop from module E. Try it before you read on.

- Count the steps with `enumerate(replies, start=1)`, and check the limit before you handle the reply.
- Remember the last tool and how many times in a row you've seen it. A different tool resets the count to 1.
- `match reply:` with `case ("answer", text):` and `case ("tool", name):` unpacks for you.
- Three endings are inside the loop. The fourth, "ended", comes after it.

## Common mistakes

- Mixing tabs and spaces, or misaligned blocks (`IndentationError`).
- `for i in range(len(items)):` then `items[i]` when `enumerate` reads better.
- Changing a list while looping over it. Loop over a copy (`items[:]`) or build a new list.
- Forgetting that `range` excludes the end.
- Writing `while True:` with no reachable `break`.

## Interview questions

**1. How do you loop with an index in Python?**
`for i, item in enumerate(items):`.

**2. What does `zip` do with lists of different length?**
Stops at the shortest; `strict=True` raises an error instead.

**3. When does a loop's else block run?**
When the loop ends normally, without `break`.

**4. What can match/case do that if/elif can't easily?**
Destructure sequences, dicts and objects while matching, for example `case ["go", direction]`.

**5. Is there a do-while loop?**
No. Use `while True:` with a `break` at the end of the body.

## Predict the output

```python
for i in range(3):
    if i == 5:
        break
else:
    print("no break")

for a, b in zip([1, 2, 3], "ab"):
    print(a, b)

print(list(range(5, 0, -2)))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
no break
1 a
2 b
[5, 3, 1]
```

The first loop never breaks, so `else` runs. `zip` stops when the string `"ab"` runs out. A negative step counts down and still excludes the end (0).
