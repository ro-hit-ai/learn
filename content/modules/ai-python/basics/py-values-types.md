# Values and types: numbers, strings, None and truthiness

## 5-minute revision card

**Key rules**

- Core types: `int` (any size), `float`, `str`, `bool`, `None`. `type(x)` tells you which.
- f-strings format text: `f"{name} has {count} items, {price:.2f} each"`.
- Falsy values: `False`, `None`, `0`, `0.0`, `""`, `[]`, `{}`, `set()`. Everything else is truthy.
- Use `==` to compare values and `is` only for `None` (`if x is None:`).
- Strings and numbers are immutable: "changing" them makes a new object.

**3 gotchas**

- `/` always gives a float (`7 / 2 == 3.5`); `//` is floor division (`7 // 2 == 3`).
- `0.1 + 0.2 != 0.3`. Compare floats with `math.isclose`.
- `bool("False")` is `True`: any non-empty string is truthy.

**3 interview one-liners**

- *`is` vs `==`?* `==` compares values, `is` checks it's the same object.
- *Mutable vs immutable?* Immutable objects (int, str, tuple) can't change after creation; lists and dicts can.
- *What is `None`?* The single "no value" object, like `null` in JavaScript.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A Python variable is a **name tag** tied to an object. `x = 5` ties the tag `x` to the object `5`.
`x = x + 1` doesn't change the 5; it makes a new object 6 and moves the tag. Some objects (lists, dicts)
can be changed in place; others (numbers, strings, tuples) can't.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `number` (one type) | `int` (exact, any size) and `float` |
| `null` / `undefined` | `None` |
| `true` / `false` | `True` / `False` |
| `` `Hi ${name}` `` | `f"Hi {name}"` |
| `===` | `==` (Python has no loose `==`) |
| `&&`, `\|\|`, `!` | `and`, `or`, `not` |
| `Math.floor(a / b)` | `a // b` |

## Numbers

```python
print(2 ** 100)        # ints never overflow
print(7 / 2, 7 // 2, 7 % 2)   # 3.5 3 1
print(round(3.14159, 2))      # 3.14
import math
print(math.isclose(0.1 + 0.2, 0.3))  # True
```

## Strings and f-strings

Strings use single or double quotes; triple quotes span lines. They are sequences, so you can index and slice.

```python
name = "Asha"
price = 1234.5
print(f"{name} paid {price:,.2f}")     # Asha paid 1,234.50
print(name.upper(), name.lower(), len(name))
print("  hi  ".strip(), "a,b,c".split(","), "-".join(["a", "b"]))
print(name[0], name[-1], name[1:3])   # A a sh
```

Format specs after `:` work like a mini language: `:.2f` two decimals, `:,` thousands separator, `:>8` right-align in 8 characters.

## None and truthiness

```python
def find_user(user_id):
    return None   # nothing found

user = find_user(7)
if user is None:
    print("not found")
```

`if items:` is the Pythonic way to check "non-empty". But careful: if `0` is a valid value, `if count:` treats it as missing.
Then write `if count is not None:`.

## Converting

`int("42")`, `float("2.5")`, `str(3)`, `bool(...)`. `int("4.5")` raises `ValueError`. Conversions never guess.

## Worked example: tidy user input

```python
def clean_name(raw):
    if raw is None:
        return "Anonymous"
    name = raw.strip()
    return name.title() if name else "Anonymous"

print(clean_name("  asha rao "))  # Asha Rao
print(clean_name("   "))          # Anonymous
print(clean_name(None))           # Anonymous
```

Three cases, three checks: missing (`None`), blank after stripping (falsy `""`), and normal.

## Why it works this way

**Why is 0.1 not exact?** A float stores a number as a sum of halves, quarters, eighths and so on. One tenth has no exact form in
that system, just as one third has none in decimals. Python keeps the nearest number it can store, and usually hides that from you:

```python
print(f"{0.1:.20f}")      # 0.10000000000000000555
print(0.5 + 0.25 == 0.75) # True: these are exact
```

So the problem isn't "floats are bad at maths". They are exact for some numbers and very close for the others. That's fine for a
similarity score and wrong for money. For money, count whole cents with `int`, or use `decimal.Decimal` with **text** as input:
`Decimal("0.1")` is exact, but `Decimal(0.1)` copies the mistake.

**Why does `//` round down and not toward zero?** So that one rule always holds: `a == (a // b) * b + a % b`, and with a positive
`b` the rest is never negative. That's why `(hour - 5) % 24` is a correct hour even when `hour` is 2.

**Why can't strings change?** Because many names can share one object. If a string could change, a function that you gave a name to
could change it behind your back, and a dict couldn't trust its keys. The price is that "changing" text makes a new object. To build
a long text, collect the parts in a list and use `"".join(parts)`.

**Why is `is` unreliable for numbers?** CPython keeps one shared object for small whole numbers, to save memory. So `is` can look
right in a small test and fail with real data. It answers "same object?", which is almost never your question.

## Common mistakes

- `if x == None:` works but `if x is None:` is the convention and can't be fooled by odd `__eq__` methods.
- Building strings with `+` and `str()` everywhere instead of one f-string.
- Comparing floats with `==`.
- Expecting `"5" + 5` to work. Python raises `TypeError`; convert explicitly.
- Using `is` to compare strings or numbers. It may *happen* to work for small values, then fail later.

## Interview questions

**1. What values are falsy in Python?**
`False`, `None`, zero of any numeric type, and empty containers or strings.

**2. Why is `0.1 + 0.2 != 0.3`?**
Floats are binary fractions, so 0.1 can't be stored exactly. Use `math.isclose` or `decimal.Decimal` for money.

**3. Difference between `/` and `//`?**
`/` is true division and returns a float; `//` divides and rounds down (toward negative infinity).

**4. Are strings mutable?**
No. Methods like `.upper()` return a new string.

**5. When should you use `is`?**
For identity checks against singletons: `None`, and sometimes `True`/`False` sentinels. Not for values.

## Predict the output

```python
print(0.1 + 0.2 == 0.3, round(2.5), round(3.5))
print("5" * 3, bool("False"), bool(""))
print(7 // -2, -7 % 3)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
False 2 4
555 True False
-4 2
```

`round` uses **banker's rounding**: halves go to the nearest even number, so 2.5 → 2 and 3.5 → 4.
`"5" * 3` repeats the string. `//` rounds toward negative infinity, so `7 // -2` is -4, and `%` follows
the sign of the right-hand side, so `-7 % 3` is 2.
