# Embeddings and similarity: cosine, dot product and distance

## 5-minute revision card

**Key rules**

- An **embedding** is a fixed-length list of numbers (a vector) that a model computes for a piece of text.
  Texts with similar meaning get vectors that point in similar directions.
- **Cosine similarity** compares directions: 1 means same direction, 0 unrelated, -1 opposite.
  **Dot product** is cosine times both lengths. **Euclidean (L2) distance** is how far apart the tips are.
- If every vector has length 1 (**normalized**), all three give the same ranking. Normalize once, then use the
  cheap dot product.
- Documents and queries must be embedded by the **same model** (and the same version and dimensions).
  Vectors from different models can't be compared at all.
- Similarity scores are only meaningful **relative to each other, for one model**. A 0.4 from one model isn't a
  0.4 from another.

**3 gotchas**

- Mixing models after an upgrade: old documents with model A, new queries with model B. Search silently returns rubbish.
- Treating a similarity score as a probability or a fixed "relevant" threshold copied from a blog.
- Embedding a whole 40-page document as one vector. The meaning gets averaged into mush (chunk it first).

**3 interview one-liners**

- *What is an embedding?* A vector a model produces so that similar meaning ends up close in space.
- *Cosine or dot product?* Same ranking on normalized vectors; dot product is cheaper, so normalize and use it.
- *Why can't you mix embedding models?* Each model has its own space; the numbers mean different things.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

Picture a huge map where every sentence is a pin. A good embedding model places pins so that "How do I get my
money back?" lands next to "Refund policy", and far from "Battery range". It does this in hundreds of
dimensions instead of two, but the idea is the same: **closeness on the map stands for closeness in meaning**.
Search becomes geometry: embed the question, then find the nearest pins.

## What the numbers are

An embedding model reads text and outputs, say, 384 or 1,024 numbers. No single number means "is about
billing"; meaning is spread across all of them. You never read the numbers. You only compare vectors.

Things that make two texts close: same topic, paraphrases, the same question asked two ways, and often a
question and its answer. Things that make them far: different topics. Things embeddings are **weak** at:
exact codes and numbers ("E42" vs "E24"), negation ("refundable" vs "not refundable" can land close), and rare
names the model never saw. That's why module D adds keyword search later.

## Three ways to compare vectors

```python
import numpy as np

a = np.array([0.6, 0.8])
b = np.array([0.8, 0.6])

dot = a @ b                                            # 0.96
cosine = dot / (np.linalg.norm(a) * np.linalg.norm(b))  # 0.96 here, because both have length 1
l2 = np.linalg.norm(a - b)                             # 0.283: a distance, so smaller is closer
print(round(float(dot), 3), round(float(cosine), 3), round(float(l2), 3))
```

For vectors of length 1 there's an exact link: **L2² = 2 - 2 × cosine**. So sorting by highest cosine, highest
dot product, or lowest L2 distance gives the same order. Most embedding APIs already return normalized
vectors (Ollama's `/api/embed` and Voyage say so in their docs); normalizing again is cheap insurance.

| Measure | Range on normalized vectors | Closer means | Use when |
|---|---|---|---|
| Dot product | -1 to 1 | larger | vectors are normalized (fastest) |
| Cosine similarity | -1 to 1 | larger | you aren't sure they're normalized |
| L2 distance | 0 to 2 | smaller | a library or index expects distances |

## Getting embeddings: three options

All three take a list of texts and return one vector per text. Send texts in **batches** (one request for many
texts), not one request each.

```python
# Not run in this course's checks: needs your own key. Shapes from the OpenAI and Voyage docs (December 2026).
from openai import OpenAI

client = OpenAI()                                      # reads OPENAI_API_KEY
resp = client.embeddings.create(model="text-embedding-3-small",
                                input=["Refund policy", "Battery range"],
                                dimensions=512)        # optional: shorter vectors (default 1,536)
vectors = [item.embedding for item in resp.data]

# Anthropic doesn't offer its own embedding model; its docs point to Voyage AI.
import voyageai

vo = voyageai.Client()                                 # reads VOYAGE_API_KEY
docs = vo.embed(["Refund policy", "Battery range"], model="voyage-4", input_type="document").embeddings
query = vo.embed(["Can I get my money back?"], model="voyage-4", input_type="query").embeddings[0]
```

```python
# Not run in this course's checks: needs Ollama running. Free and local after a one-time download:
#   ollama pull all-minilm        (46 MB, English, 384 numbers per vector)
#   ollama pull embeddinggemma    (622 MB, better quality, multilingual)
import json
import urllib.request

body = json.dumps({"model": "all-minilm", "input": ["Refund policy", "Battery range"]}).encode()
req = urllib.request.Request("http://localhost:11434/api/embed", data=body,
                             headers={"Content-Type": "application/json"})
vectors = json.loads(urllib.request.urlopen(req).read())["embeddings"]
```

| | OpenAI `text-embedding-3-small` | Voyage `voyage-4` | Ollama `all-minilm` |
|---|---|---|---|
| Where it runs | hosted | hosted | your machine |
| Default size | 1,536 (shorten with `dimensions`) | 1,024 | 384 |
| Max input | 8,192 tokens | 32,000 tokens | 512 tokens |
| Price (checked Dec 2026) | $0.02 per million tokens on its model page | $0.06 per million, first 200 million tokens free | free |

Some models want to know whether a text is a **query** or a **document** (Voyage's `input_type`; other models
use a text prefix). Questions and documents look different, and this helps the model place them near each
other. The lab's embedders take a `kind` argument for this reason.

Embedding is cheap compared with generation: a 10,000-page help centre is a few million tokens, which is cents
to embed once. The cost that matters is **re-embedding everything** when you change model.

## Worked example: nearest neighbours by hand

```python
import numpy as np

# Pretend 3-number embeddings (real ones have hundreds of numbers)
docs = {
    "Refund policy":        [0.9, 0.1, 0.0],
    "Deposit release":      [0.7, 0.3, 0.1],
    "Battery range":        [0.0, 0.2, 0.95],
    "Unlocking with the app": [0.1, 0.9, 0.2],
}
names = list(docs)
matrix = np.array(list(docs.values()))
matrix = matrix / np.linalg.norm(matrix, axis=1, keepdims=True)   # normalize every row

query = np.array([0.85, 0.2, 0.05])                               # "Can I get my money back?"
query = query / np.linalg.norm(query)

scores = matrix @ query                                           # one dot product per document
for i in np.argsort(-scores):                                     # highest first
    print(f"{scores[i]:.3f}  {names[i]}")
```

Two lines do the work: normalize the rows, then `matrix @ query` scores every document at once. Lesson D4
turns this into a real index.

## Common mistakes

- Embedding documents with one model and queries with another, or changing `dimensions` between them.
- Comparing raw dot products of vectors that aren't normalized: long texts with big vectors win unfairly.
- Copying a "relevance threshold" (like 0.8) from another model. Calibrate on your own data.
- Sending one request per text when the API takes a list. It's slower and hits rate limits sooner.
- Logging whole embedding vectors. They're large and useless to read; log the ids and scores instead.
- Forgetting that embeddings can leak information about the text. Treat stored vectors like the text itself.

## Interview questions

**1. What is an embedding and why is it useful for search?**
A vector produced by a model so that texts with similar meaning are close together. Search becomes "find the
nearest vectors", which finds paraphrases that keyword search would miss.

**2. Cosine similarity versus dot product versus Euclidean distance?**
Cosine compares direction only; dot product also grows with vector length; Euclidean measures the gap between
the tips. On normalized vectors they produce the same ranking, so systems normalize and use the dot product.

**3. You upgraded the embedding model and search got worse. Why might that be?**
If old documents weren't re-embedded, queries from the new model are compared with vectors from the old one,
which live in a different space. Every vector must come from the same model and settings.

**4. Where do embeddings struggle?**
Exact identifiers and numbers, negation, rare names and domain jargon the model never saw. Hybrid search
(keyword plus vector) covers many of these.

**5. How would you choose an embedding model?**
Test two or three candidates on a small set of your own questions with known answers (recall@k, lesson D11),
then weigh quality against price, vector size (storage and speed), input length, languages and whether data
may leave your servers.

## Predict the output

```python
import numpy as np

a = np.array([3.0, 4.0])
b = np.array([6.0, 8.0])
c = np.array([4.0, -3.0])
print(a @ b, np.linalg.norm(a - b))
print(round(float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b))), 2), a @ c)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
50.0 5.0
1.0 0.0
```

`b` is `a` doubled: a big dot product and a distance of 5, yet a cosine of exactly 1 (same direction). `c` is at a
right angle to `a`, so their dot product is 0.
