# Vector search from scratch with NumPy

## 5-minute revision card

**Key rules**

- A vector index stores **vectors, ids and metadata**, and answers "which k vectors are closest to this one?"
- **Brute force** (also called exact or flat search): score the query against every vector with one matrix
  product, then take the top k. It's always correct, and fast enough for tens of thousands of vectors.
- Cost per query is about **n × d** multiply-adds, and memory is **n × d × 4 bytes** for float32.
  One million 768-number vectors is about 3 GB.
- Use `np.argpartition` to find the top k in linear time, then sort only those k.
- **Filter before ranking** (pre-filter) when you can: post-filtering the top k can leave you with too few results.

**3 gotchas**

- Forgetting to normalize either the stored vectors or the query, so dot product isn't cosine any more.
- `np.argsort` on a million scores for every query when you only need 5.
- Adding vectors one at a time with `np.vstack` in a loop: each call copies everything (quadratic time).

**3 interview one-liners**

- *How does exact vector search work?* Normalize, one matrix product for all scores, take the top k.
- *When is brute force enough?* Up to roughly 100,000 vectors, or whenever exact results matter more than speed.
- *Pre-filter or post-filter?* Pre-filter for correctness; post-filter needs over-fetching to avoid empty results.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

A flat index is a **spreadsheet with one row per chunk**: an id column, some metadata columns, and a few hundred
number columns for the vector. A search multiplies every row by the query and sorts by the result. Nothing
clever, so nothing can go wrong, but every query reads the whole spreadsheet. Lesson D5's approximate indexes
exist only to avoid reading every row.

## The core: one matrix product

```python
import numpy as np

rng = np.random.default_rng(0)
vectors = rng.standard_normal((10_000, 384)).astype(np.float32)
vectors /= np.linalg.norm(vectors, axis=1, keepdims=True)        # normalize once, when adding

query = rng.standard_normal(384).astype(np.float32)
query /= np.linalg.norm(query)                                    # normalize every query too

scores = vectors @ query                                          # 10,000 cosine similarities
k = 5
top = np.argpartition(-scores, k)[:k]                             # the best 5, in no particular order
top = top[np.argsort(-scores[top])]                               # now sort just those 5
print(top, scores[top].round(3))
```

`argpartition(-scores, k)` moves the k largest scores to the front without sorting everything: linear time
instead of n log n. With 10 million scores that matters; with 1,000 it doesn't.

**Many queries at once.** Stack the queries into a matrix `Q` (q × d). Then `Q @ vectors.T` gives a q × n
matrix of scores in one call, which uses fast BLAS routines and is far quicker than a Python loop.

## Why it stops scaling

| Vectors | 768 numbers each, float32 | Work per query |
|---|---|---|
| 10,000 | 31 MB | 7.7 million multiply-adds: well under a millisecond |
| 1,000,000 | 3.1 GB | 768 million: tens of milliseconds, all of RAM bandwidth |
| 100,000,000 | 307 GB | doesn't fit in one machine's memory |

Two ways out, usually combined: **approximate search** (look at a small part of the data, lesson D5) and
**smaller vectors** (fewer dimensions, or 16-bit or 8-bit numbers instead of 32-bit). Brute force stays
useful forever as the **ground truth** you measure approximate indexes against.

## Filters: before or after ranking?

Users ask questions inside a context: only public pages, only this customer's documents, only 2026.

- **Pre-filter**: drop rows that don't match, then rank what's left. Always returns k results if k exist.
  Easy for a flat index (a boolean mask).
- **Post-filter**: rank everything, take the top k, then drop non-matching ones. You can end up with 1 result
  or none, even though plenty of matching rows exist further down. Fix it by fetching more (say 4k) and
  retrying with more if too few survive. That's what the lab's FAISS wrapper does, and what pgvector's
  **iterative index scans** do inside Postgres (lesson D6).

Access control filters (who may see what) must **never** be left to the prompt. Filter in the search.

## Worked example: a small index class

```python
import numpy as np

class FlatIndex:
    def __init__(self, dim):
        self.dim, self.ids, self.metas = dim, [], []
        self.rows = []                                   # a list, stacked lazily: no quadratic vstack

    def add(self, id_, vector, meta=None):
        v = np.asarray(vector, dtype=np.float32)
        self.ids.append(id_)
        self.metas.append(meta or {})
        self.rows.append(v / np.linalg.norm(v))

    def search(self, query, k=3, where=None):
        matrix = np.vstack(self.rows)
        q = np.asarray(query, dtype=np.float32)
        scores = matrix @ (q / np.linalg.norm(q))
        if where:                                        # pre-filter: non-matching rows can't win
            mask = np.array([all(m.get(key) == val for key, val in where.items()) for m in self.metas])
            scores = np.where(mask, scores, -np.inf)
        order = np.argsort(-scores)[:k]
        return [(self.ids[i], round(float(scores[i]), 3)) for i in order if np.isfinite(scores[i])]

index = FlatIndex(2)
index.add("refunds", [0.9, 0.1], {"access": "public"})
index.add("discounts", [0.8, 0.2], {"access": "staff"})
index.add("battery", [0.1, 0.9], {"access": "public"})
print(index.search([1, 0], k=2))
print(index.search([1, 0], k=2, where={"access": "public"}))
```

The second search skips the staff page and still returns two results. A post-filter with k=2 would have
returned only one.

## Common mistakes

- Storing un-normalized vectors and then treating dot products as cosine similarities.
- Growing a NumPy array row by row in a loop (`vstack` copies everything each time).
- Sorting all n scores per query instead of using `argpartition`.
- Post-filtering without over-fetching, so filtered searches return too few results.
- Building an approximate index for 5,000 chunks, where exact search takes a fraction of a millisecond.
- Using float64 by accident: it doubles memory for no gain in search quality.

## Interview questions

**1. How would you implement nearest-neighbour search without a library?**
Normalize all vectors once, keep them in one matrix, compute `matrix @ query` for all scores, take the top k
with `argpartition`, then sort those k. Keep ids and metadata in parallel lists.

**2. What's the time and memory cost of brute-force search?**
O(n × d) per query and n × d × 4 bytes for float32 storage. For a million 768-dimensional vectors that's about
3 GB and hundreds of millions of operations per query.

**3. Why use argpartition instead of argsort?**
argpartition finds the k largest in linear time without fully sorting; you then sort only k items. For large
n and small k that's much faster.

**4. What is the difference between pre-filtering and post-filtering?**
Pre-filtering removes non-matching items before ranking, so you always get k matches if they exist.
Post-filtering ranks first and filters the top k afterwards, which can return too few results unless you
over-fetch.

**5. When is exact search the right choice in production?**
When the collection is small (tens of thousands), when filters cut the candidates down to a small set
(one user's documents), or when you need guaranteed exact results, for example as the ground truth for evaluation.

## Predict the output

```python
import numpy as np

scores = np.array([0.2, 0.9, 0.5, 0.7])
top2 = np.argpartition(-scores, 2)[:2]
print(sorted(top2.tolist()))
print(np.argsort(-scores)[:3].tolist())
print(f"{1_000_000 * 768 * 4 / 1e9:.1f} GB")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[1, 3]
[1, 3, 2]
3.1 GB
```

argpartition guarantees which items are in the top 2 (indexes 1 and 3) but not their order, hence `sorted`.
argsort orders everything. A million 768-number float32 vectors take about 3.1 GB.
