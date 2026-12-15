# NumPy: arrays, broadcasting and vector maths

## 5-minute revision card

**Key rules**

- `np.array([...])` makes an array: one type for every element, fixed size, fast maths.
- `a.shape` is the size of each dimension: `(3,)` is a vector, `(2, 3)` is 2 rows and 3 columns.
- Maths applies to **every element** at once: `a * 2`, `a + b`, `np.sqrt(a)`. No loops.
- `axis=0` works **down** the rows (one result per column); `axis=1` works **across** each row.
- Boolean masks filter: `a[a > 0]`. Combine with `&` and `|`, with brackets: `a[(a > 0) & (a < 5)]`.

**3 gotchas**

- `a * b` multiplies element by element. The dot product is `a @ b` (or `np.dot`).
- Slices are **views**: changing `a[:2]` changes `a`. Use `.copy()` when you need a separate array.
- `and` / `or` don't work on arrays; use `&` / `|` and brackets around each comparison.

**3 interview one-liners**

- *Why is NumPy fast?* The loops run in compiled code over one block of memory of a single type, not over Python objects.
- *What is broadcasting?* Stretching a smaller array across a bigger one (without copying) when their shapes are compatible.
- *What is cosine similarity?* The dot product of two vectors divided by their lengths: 1 means same direction, 0 means unrelated.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A Python list is a **shelf of boxes**, each holding any kind of object; maths means opening every box one by one.
A NumPy array is an **egg tray**: every slot the same size and type, packed side by side. A machine can process the
whole tray in one pass. That's why `a * 2` on a million numbers is around a hundred times faster than a loop.

Why an AI engineer cares: an **embedding** is a vector of numbers (often 384 to 3072 of them) that represents the
meaning of a piece of text. Finding similar texts means comparing vectors, which is exactly what this lesson does.

## Coming from JavaScript

| JavaScript | NumPy |
|---|---|
| `arr.map(x => x * 2)` | `a * 2` |
| `arr.reduce((s, x) => s + x, 0)` | `a.sum()` |
| `arr.filter(x => x > 0)` | `a[a > 0]` |
| `Float32Array` | `np.array(..., dtype=np.float32)` |
| nested arrays for a matrix | one 2-D array with `shape == (rows, cols)` |

## Arrays and shapes

```python
import numpy as np

v = np.array([1.0, 2.0, 3.0])
m = np.array([[1, 2, 3], [4, 5, 6]])
print(v.shape, m.shape, m.ndim)           # (3,) (2, 3) 2
print(np.zeros(3), np.ones((2, 2)), np.arange(5), np.linspace(0, 1, 5))
print(m[0], m[:, 1], m[1, 2])             # first row, second column, one element
print(m.reshape(3, 2))
```

## Vectorised maths and aggregations

```python
prices = np.array([0.5, 3.0, 15.0])           # dollars per million tokens for three models
tokens = np.array([120_000, 40_000, 2_000])
cost = prices * tokens / 1_000_000            # element by element
print(cost, cost.sum().round(4))

scores = np.array([[0.9, 0.7, 0.8],           # rows: models, columns: test questions
                   [0.6, 0.9, 0.5]])
print(scores.mean(axis=1))                    # average per model  -> [0.8 0.66666667]
print(scores.max(axis=0))                     # best score per question
print(scores.argmax(axis=0))                  # which model was best on each question
```

## Boolean masks

```python
latency_ms = np.array([120, 340, 95, 1500, 210, 880])
slow = latency_ms > 500
print(slow)                                   # [False False False  True False  True]
print(latency_ms[slow], slow.sum(), slow.mean())    # values, how many, what fraction
print(np.where(slow, "slow", "ok"))
print(np.percentile(latency_ms, [50, 95]))
```

`slow.sum()` counts the `True`s, and `slow.mean()` gives the fraction. Both are handy for evaluation reports.

## Broadcasting

```python
m = np.array([[1, 2, 3], [4, 5, 6]])     # shape (2, 3)
print(m + np.array([10, 20, 30]))        # (3,) is stretched across both rows
print(m - m.mean(axis=1, keepdims=True)) # (2, 1) is stretched across the columns: centre each row
```

Shapes are compared from the right; each pair of sizes must be equal or one of them must be 1. `keepdims=True`
keeps the result as `(2, 1)` instead of `(2,)` so it lines up with the rows.

## Worked example: find the most similar texts

Pretend these are embeddings (real ones come from a model in module D and have hundreds of numbers):

```python
import numpy as np

docs = ["reset your password", "change the account password", "opening hours", "refund policy"]
emb = np.array([[0.9, 0.1, 0.0],
                [0.8, 0.2, 0.1],
                [0.0, 0.1, 0.9],
                [0.1, 0.9, 0.2]])
query = np.array([0.85, 0.15, 0.05])          # "I forgot my password"

def normalise(x):
    return x / np.linalg.norm(x, axis=-1, keepdims=True)

scores = normalise(emb) @ normalise(query)     # one cosine similarity per document
order = np.argsort(-scores)                   # best first
for i in order[:2]:
    print(f"{scores[i]:.3f}  {docs[i]}")
```

Normalising every vector to length 1 first turns cosine similarity into a plain dot product, and `matrix @ vector`
computes all the dot products in one go. Vector databases do exactly this, with clever indexes so they don't have
to compare against every row.

## Common mistakes

- Writing `for` loops over array elements. Look for the vectorised version first.
- Using `*` when you meant `@`.
- Mixing up `axis=0` and `axis=1`. Check the result's shape.
- Dividing by a vector's length when it might be 0: guard zero vectors before normalising.
- Forgetting that slices are views and changing the original by accident.

## Interview questions

**1. Why use NumPy instead of Python lists for numbers?**
Arrays store one type in one block of memory and run operations in compiled loops, so they're much faster and use less memory, and the code is shorter.

**2. Explain broadcasting with an example.**
Adding a shape `(3,)` vector to a `(2, 3)` matrix adds the vector to each row: shapes are matched from the right and a size of 1 (or a missing dimension) is stretched.

**3. What's the difference between `a * b` and `a @ b`?**
`*` multiplies matching elements; `@` is matrix multiplication (the dot product for two vectors).

**4. How do you compute cosine similarity for one query against many vectors?**
Normalise the rows and the query to length 1, then `matrix @ query`; sort the scores with `argsort` to get the best matches.

**5. What does `axis` mean in `sum(axis=0)`?**
The dimension that gets collapsed: `axis=0` combines the rows, leaving one value per column.

## Predict the output

```python
import numpy as np

a = np.array([[1, 2, 3], [4, 5, 6]])
print(a.shape, a.ndim)
print(a.sum(axis=0))
print(a.mean(axis=1))
print(a * 10 + np.array([1, 0, -1]))
print(a[a % 2 == 0])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
(2, 3) 2
[5 7 9]
[2. 5.]
[[11 20 29]
 [41 50 59]]
[2 4 6]
```

`axis=0` adds down each column; `axis=1` averages each row (means are floats, printed as `2.` and `5.`). The
`[1, 0, -1]` row is broadcast to both rows. The mask keeps the even numbers, in reading order, as a flat array.
