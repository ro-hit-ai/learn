# Iterators and generators: lazy data and streaming

## 5-minute revision card

**Key rules**

- An **iterable** can be looped over (list, str, dict, file). An **iterator** hands out one item per `next()` and remembers where it is.
- A function with `yield` is a **generator function**: calling it returns a generator and runs nothing yet.
- Generators are **lazy**: each value is made only when asked for, so memory stays small.
- A generator can be used **once**. When it's done, it's empty.
- `itertools` has ready-made lazy tools: `islice`, `chain`, `batched` (3.12+), `count`, `groupby`.

**3 gotchas**

- Looping over the same generator twice: the second loop gets nothing.
- `len(gen)` and `gen[0]` don't work. Use `list(gen)` if you really need them (and lose the laziness).
- Code before the first `yield` doesn't run when you call the function; it runs on the first `next()`.

**3 interview one-liners**

- *Generator vs list?* A list stores every item now; a generator produces them one at a time when asked.
- *What does `yield` do?* Hands a value to the caller and pauses the function until the next value is requested.
- *What is `yield from`?* It yields every item of another iterable, as if you looped and yielded each.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A list is a **printed book**: every page exists before you start reading. A generator is a **storyteller**:
each time you say "next", they tell you one more sentence, and they don't plan the rest until you ask.
That's why a generator can describe a million lines, or an endless stream, using almost no memory.

You've already used this without noticing: `for line in f` reads a file lazily, and `range(10**9)` doesn't build
a billion numbers.

Streaming LLM replies work the same way: the SDK gives you a generator of small text pieces as the model
produces them, and your loop prints each piece as it arrives.

## Coming from JavaScript

| JavaScript | Python |
|---|---|
| `function* gen() { yield 1 }` | `def gen(): yield 1` |
| `it.next()` returns `{value, done}` | `next(it)` returns the value or raises `StopIteration` |
| `for (const x of it)` | `for x in it:` |
| `[Symbol.iterator]()` | `__iter__()` |
| `for await (const chunk of stream)` | `for chunk in stream:` (or `async for`, later) |

## Iterables and iterators by hand

```python
letters = ["a", "b"]
it = iter(letters)        # ask the iterable for an iterator
print(next(it))           # a
print(next(it))           # b
print(next(it, "done"))   # done   (a default instead of StopIteration)
```

A `for` loop does exactly this: call `iter()`, then `next()` until `StopIteration`.

## Generator functions

```python
def countdown(n):
    print("starting")
    while n > 0:
        yield n
        n -= 1
    print("finished")

gen = countdown(3)        # nothing printed yet
print(next(gen))          # starting, then 3
print(list(gen))          # [2, 1] after "finished"
print(list(gen))          # []: already used up
```

Each `yield` pauses the function with all its local variables intact; the next `next()` resumes right after it.

## Lazy pipelines

Generators chain together. Each stage pulls one item at a time from the stage before:

```python
def read_lines(lines):
    for line in lines:
        yield line.strip()

def non_empty(lines):
    return (line for line in lines if line)     # generator expression

def numbered(lines):
    for n, line in enumerate(lines, start=1):
        yield f"{n}: {line}"

raw = ["intro", "", "  vectors  ", "", "search"]
for row in numbered(non_empty(read_lines(raw))):
    print(row)
```

With a real file you'd pass the file object as `lines`, and the pipeline would handle a file of any size.

## itertools: lazy power tools

```python
from itertools import batched, chain, count, islice

print(list(islice(count(1), 5)))                   # [1, 2, 3, 4, 5] from an endless counter
print(list(chain([1, 2], (3, 4))))                 # [1, 2, 3, 4]
print(list(batched(range(7), 3)))                  # [(0, 1, 2), (3, 4, 5), (6,)]
```

`batched` (Python 3.12+) is what you'll use to send texts to an embedding API in groups of, say, 100.

## Worked example: simulate a streamed reply

```python
import time

def fake_stream(text, delay=0.0):
    for word in text.split(" "):
        time.sleep(delay)          # a real API waits for the model here
        yield word + " "

pieces = []
for piece in fake_stream("Generators make streaming feel instant."):
    print(piece, end="")           # show each piece as soon as it arrives
    pieces.append(piece)
print()
full = "".join(pieces).strip()
print(len(full.split()), "words")
```

Two things to copy into real projects: show pieces as they come (users see progress immediately) **and** collect
them, because you'll want the full reply afterwards for logging or for the next turn of the conversation.
The fake client you'll use in the LLM module streams exactly like this.

## Common mistakes

- Reusing a used-up generator and getting empty results without any error.
- Calling `list()` on a huge or endless generator.
- Forgetting that a generator function needs to be **called**: `for x in countdown` (missing `(3)`) fails.
- Returning a list from a function that's only ever looped over once. A generator would use less memory.
- Writing a custom iterator class when a generator function is three lines.

## Interview questions

**1. What's the difference between an iterable and an iterator?**
An iterable can produce an iterator (`iter(x)`) and can usually be looped many times. An iterator produces values with `next()`, keeps its position, and is used up after one pass.

**2. Why use a generator instead of a list?**
It computes values on demand, so memory stays constant and work starts immediately. It suits large files, endless streams and pipelines.

**3. What happens when a generator function is called?**
Nothing in its body runs; it returns a generator object. The body runs up to the first `yield` on the first `next()`.

**4. How would you process a file of 10 million lines in batches of 1000?**
Iterate over the file lazily and group lines with `itertools.batched(f, 1000)` (or `islice` in a loop), handling one batch at a time.

**5. How do streaming LLM responses relate to generators?**
The SDK yields small chunks as the server sends them; you consume them with a `for` loop, display each one, and join them for the full text.

## Predict the output

```python
def gen():
    print("A")
    yield 1
    print("B")
    yield 2

g = gen()
print("made")
print(next(g))
print(sum(g))
print(list(g))

squares = (n * n for n in range(4))
print(3 * 3 in squares, list(squares))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
made
A
1
B
2
[]
True []
```

Creating `g` runs nothing. `next(g)` runs up to the first `yield`. `sum(g)` takes what's left (just `2`), so
`list(g)` is empty. The `in` check consumes the generator expression up to and including `9`, and since `9` is
the last square, nothing is left for `list`.
