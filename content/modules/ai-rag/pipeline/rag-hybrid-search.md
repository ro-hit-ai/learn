# Hybrid search: keywords plus vectors

## 5-minute revision card

**Key rules**

- **Vector search** finds meaning ("money back" finds "refund"); **keyword search** finds exact strings
  (error codes, product ids, names, rare jargon). Real questions need both.
- **BM25** is the standard keyword score. A term counts more if it's **rare** in the collection (IDF), counts
  less with each repeat (**saturation**, controlled by `k1`), and counts less in **long documents** (`b`).
- **Hybrid search**: run both searches, then fuse. **Reciprocal rank fusion** (RRF) adds `1 / (k + rank)` from
  each list (k = 60 is the usual constant). It uses ranks only, so the two score scales never have to match.
- Score fusion (`alpha × vector + (1 - alpha) × keyword`) needs both scores **normalized** first, and alpha tuned.
- Postgres can do the keyword half with `tsvector` and `ts_rank_cd`, next to pgvector in the same database.

**3 gotchas**

- Adding raw BM25 scores (0 to 20 or more) to cosine similarities (0 to 1). The bigger scale silently wins.
- Tokenizers splitting "LB-200" or "E42" in ways you didn't expect. Test your codes.
- Turning hybrid on without measuring: it usually helps, but check on your own questions.

**3 interview one-liners**

- *Why hybrid search?* Embeddings miss exact identifiers and rare terms; keywords miss paraphrases.
- *What is RRF?* Sum of 1/(k + rank) across result lists; robust because it ignores incompatible score scales.
- *What does BM25's IDF do?* Gives rare words more weight than common ones.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

Two librarians search for you. One understands what you **mean** but is vague about exact codes; the other
matches **exact words** but doesn't know synonyms. You ask both for their top 20 and trust most the books that
both put near the top. That's hybrid search with rank fusion.

## When each one wins

| Question | Vector search | Keyword search (BM25) |
|---|---|---|
| "Can I get my money back?" | finds Refunds | misses (no shared word "refund") |
| "What does E42 mean?" | may drift to other errors | finds the exact code |
| "LB-200 battery" | ok | strong: rare token |
| "bike won't unlock, app says no signal" | strong | partial |
| Typos ("refnd") | often ok | misses (unless fuzzy matching) |

## BM25 in a few lines of maths

For each query term in a document:

```text
score = IDF(term) × tf × (k1 + 1) / (tf + k1 × (1 - b + b × doc_length / average_length))

IDF(term) = ln(1 + (N - df + 0.5) / (df + 0.5))      N = documents, df = documents containing the term
```

- `tf` (term frequency): how often the term appears. The fraction **saturates**: the 10th "bike" adds far less
  than the 1st. `k1` (usually 1.2 to 2.0) sets how fast.
- `b` (usually 0.75) is length normalization: long documents mention everything a bit, so they're discounted.
- A document's score is the sum over the query's terms. Words in no document add nothing.

## Fusing two result lists

**Reciprocal rank fusion**:

```python
def rrf(rankings, k=60):
    scores = {}
    for ranking in rankings:
        for rank, doc_id in enumerate(ranking, 1):
            scores[doc_id] = scores.get(doc_id, 0) + 1 / (k + rank)
    return sorted(scores, key=lambda d: -scores[d])

print(rrf([["refunds", "deposit", "prices"],      # vector search
           ["unlock", "refunds", "stations"]]))   # keyword search
```

"refunds" is near the top of both lists, so it wins. The constant `k` damps the difference between rank 1 and
rank 2, so one list can't dominate. **Score fusion** instead min-max normalizes each list's scores to 0..1 and
takes a weighted sum; it can use score gaps that RRF throws away, but you must tune the weight (assignment).

## Keyword search in Postgres

The lab's `chunks` table already has a generated `tsv` column and a GIN index (lesson D6):

```sql
-- Not run in this course's checks (no Postgres on the checking machine).
SELECT id, ts_rank_cd(tsv, query) AS rank
FROM chunks, plainto_tsquery('english', 'error E42 meaning') AS query
WHERE tsv @@ query AND access = 'public'
ORDER BY rank DESC
LIMIT 20;
```

Run this and the vector query, then fuse the two id lists with `rrf` in Python. `ts_rank_cd` ranks by how
often and how close together the terms appear, but unlike BM25 it doesn't weigh terms by how rare they are in
the whole table; Postgres extensions exist that add true BM25. The `'english'` configuration also stems words
("refunds" becomes "refund") and drops stop words; check how your codes are tokenized with
`SELECT to_tsvector('english', 'Error E42 on the LB-200');`.

## Worked example: hybrid fixes the meaning failure

```python
import math
import re

docs = {
    "battery": "Battery and range: the LB-200 battery gives about 60 km of range in eco mode.",
    "unlock": "Unlocking: if the app shows error E42 the bike has no signal.",
    "prices": "Hire prices: the LB-200 electric bike costs 7 euros per hour.",
}

def tokens(text):
    return re.findall(r"[a-z0-9]+", text.lower())

def bm25(query, docs, k1=1.5, b=0.75):
    toks = {i: tokens(t) for i, t in docs.items()}
    avg = sum(map(len, toks.values())) / len(toks)
    scores = {}
    for term in set(tokens(query)):
        df = sum(term in t for t in toks.values())
        idf = math.log(1 + (len(toks) - df + 0.5) / (df + 0.5))
        for i, t in toks.items():
            tf = t.count(term)
            if tf:
                scores[i] = scores.get(i, 0) + idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * len(t) / avg))
    return sorted(scores, key=lambda i: -scores[i])

vector_ranking = ["unlock", "prices", "battery"]                  # a vector search that missed the point
keyword_ranking = bm25("electric bike range km", docs)
print(keyword_ranking)
print(rrf([vector_ranking, keyword_ranking]))                     # rrf from the block above
```

```text
['battery', 'prices', 'unlock']
['unlock', 'battery', 'prices']
```

Keyword search puts "battery" first because "range" and "km" are rare and appear only there. After fusion,
battery climbs from third to second, so a top-2 cut now includes it. Notice the exact tie: "unlock" and
"battery" are each 1st in one list and 3rd in the other, and the stable sort keeps the first-seen one ahead.
RRF reconciles two opinions; when they flatly disagree, it can't tell which is right. A reranker (next
lesson) reads the question and each passage and can.

## Common mistakes

- Adding scores from different systems without normalizing them.
- Running hybrid search without per-list limits: fuse the top 20 to 50 of each, not everything.
- Forgetting to apply the same filters (access, section) to both searches.
- Using a stemming text-search configuration on product codes and getting no matches.
- Assuming hybrid is always better. Measure recall@k with and without it (lesson D11).

## Interview questions

**1. Why combine keyword and vector search?**
They fail differently: embeddings handle paraphrase and meaning but blur exact identifiers and rare terms;
keyword search matches exact tokens but misses synonyms. Fusing both raises recall on real queries.

**2. Explain BM25.**
A ranking function summing, over query terms, the inverse document frequency times a saturating function of
term frequency, normalized by document length. Rare terms matter more; repeats matter less; long documents are
discounted.

**3. What is reciprocal rank fusion and why is it popular?**
Each document scores the sum of 1/(k + rank) over the lists it appears in. It needs no score calibration, has
one gentle parameter, and works across any retrieval methods.

**4. RRF or weighted score fusion?**
RRF is the robust default. Weighted fusion of normalized scores can do better when tuned, since it keeps the
size of score gaps, but needs normalization and a tuned weight per dataset.

**5. How would you add keyword search to a pgvector setup?**
Add a generated tsvector column with a GIN index, query it with a tsquery and ts_rank_cd under the same filters,
run the vector query separately, and fuse the two id lists with RRF in the application (or in SQL with CTEs).

## Predict the output

```python
def rrf(rankings, k=60):
    s = {}
    for ranking in rankings:
        for rank, d in enumerate(ranking, 1):
            s[d] = s.get(d, 0) + 1 / (k + rank)
    return sorted(s, key=lambda d: -s[d])

print(rrf([["a", "b", "c"], ["c", "a"]]))
print(rrf([["a", "b"], ["b", "a"]], k=1))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['a', 'c', 'b']
['a', 'b']
```

`a` is 1st and 2nd, `c` is 3rd and 1st: 1/61 + 1/62 beats 1/63 + 1/61, and `b` appears in one list only. In the
second case both score 1/2 + 1/3 exactly; Python's sort is stable, so the tie keeps first-seen order.
