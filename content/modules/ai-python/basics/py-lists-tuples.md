# Lists and tuples: slicing, unpacking and sorting

## 5-minute revision card

**Key rules**

- A list is an ordered, changeable sequence: `[1, 2, 3]`. A tuple is the fixed version: `(1, 2, 3)`.
- Slicing: `items[start:stop:step]`, end excluded. `items[:]` is a shallow copy; `items[::-1]` reverses.
- Unpacking: `x, y = point`, `first, *rest = items`, swap with `a, b = b, a`.
- `sorted(items)` returns a new list; `items.sort()` sorts in place and returns `None`.
- Sort by anything with `key=`: `sorted(users, key=lambda u: u["age"], reverse=True)`.

**3 gotchas**

- `b = a` doesn't copy a list. Both names point at the same list.
- `x = x.sort()` sets `x` to `None`.
- A one-item tuple needs a comma: `(5,)`. `(5)` is just 5.

**3 interview one-liners**

- *List vs tuple?* Lists change; tuples don't, so tuples can be dict keys and signal "fixed record".
- *Shallow copy?* A new outer list whose items are the same objects as before.
- *Negative index?* Counts from the end: `items[-1]` is the last item.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A list is a **row of numbered boxes** that you can add to, remove from and rearrange. A tuple is the same
row **shrink-wrapped**: you can read it, but not change it. Variables hold a pointer to the row, so two
names can point at the same row.

## Lists

```python
scores = [70, 85, 92]
scores.append(60)          # [70, 85, 92, 60]
scores.insert(0, 100)      # [100, 70, 85, 92, 60]
scores.remove(85)          # removes the first 85
last = scores.pop()        # removes and returns 60
print(len(scores), 92 in scores, scores.count(70))
scores.extend([1, 2])      # add many
```

## Slicing

```python
letters = ["a", "b", "c", "d", "e"]
print(letters[1:3])    # ['b', 'c']
print(letters[:2])     # ['a', 'b']
print(letters[-2:])    # ['d', 'e']
print(letters[::2])    # ['a', 'c', 'e']
print(letters[::-1])   # reversed copy
```

Slices never raise IndexError: `letters[10:20]` is just `[]`.

## Tuples and unpacking

```python
point = (3, 4)
x, y = point
name, age = "Asha", 31          # a tuple without parentheses
first, *middle, last = [1, 2, 3, 4, 5]   # 1, [2, 3, 4], 5
a, b = 1, 2
a, b = b, a                       # swap
```

Functions that return "several things" really return one tuple: `return total, count`.

## Sorting

```python
people = [("asha", 31), ("ben", 25), ("chen", 40)]
by_age = sorted(people, key=lambda p: p[1])
oldest_first = sorted(people, key=lambda p: p[1], reverse=True)
by_name_len_then_name = sorted(people, key=lambda p: (len(p[0]), p[0]))
```

Sorting is **stable**: equal items keep their order, so you can sort by a second key first, then the first.

## Worked example: keep the last N messages

Chat apps send only recent messages to an LLM to stay within the context window:

```python
def recent(messages, n):
    if n <= 0:
        return []
    return messages[-n:]

history = ["hi", "hello", "how are you", "fine", "great"]
print(recent(history, 2))   # ['fine', 'great']
print(recent(history, 10))  # all five, no error
```

Why the `n <= 0` check? `messages[-0:]` is `messages[0:]`, the whole list.

## Common mistakes

- Aliasing: `b = a` then changing `b` changes `a`. Copy with `a[:]`, `list(a)` or `a.copy()`.
- `[[]] * 3` creates three references to the **same** inner list. Use `[[] for _ in range(3)]`.
- Assigning the result of `.sort()`, `.append()` or `.reverse()`: they return `None`.
- Using a list where a set would make `in` checks fast.

## Interview questions

**1. How do you copy a list?**
`a[:]`, `list(a)` or `a.copy()` for a shallow copy; `copy.deepcopy(a)` when items are themselves lists or dicts you'll change.

**2. Why can a tuple be a dict key but a list can't?**
Dict keys must be hashable, which needs immutability. Lists can change, so their hash couldn't stay stable.

**3. Difference between `sorted()` and `.sort()`?**
`sorted` works on any iterable and returns a new list; `.sort()` sorts a list in place and returns `None`.

**4. What does `items[::-1]` do?**
Returns a reversed copy (a slice with step -1).

**5. How do you sort by two keys?**
Return a tuple from `key`: `key=lambda u: (u["team"], -u["score"])`.

## Predict the output

```python
a = [1, 2]
b = a
c = a[:]
b.append(3)
print(a, c)

x, *rest = (10, 20, 30)
print(x, rest)

grid = [[0] * 2] * 2
grid[0][0] = 9
print(grid)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[1, 2, 3] [1, 2]
10 [20, 30]
[[9, 0], [9, 0]]
```

`b` is the same list as `a`; `c` is a copy. Star-unpacking always gives a list. `[[0] * 2] * 2` repeats a
reference to one inner list, so changing "row 0" changes both rows.
