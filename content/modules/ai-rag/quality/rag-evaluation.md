# Evaluating RAG: retrieval metrics and faithfulness

## 5-minute revision card

**Key rules**

- Evaluate **retrieval** and **generation** separately. If the right chunk isn't retrieved, no prompt can fix
  the answer, and you need to know which stage broke.
- A **golden set**: 30 to 200 real questions, each with the ids of the chunks (or pages) that answer it, and
  ideally a short reference answer. Include hard cases: codes, follow-ups, unanswerable questions.
- Retrieval metrics: **hit rate@k** (any relevant in the top k), **recall@k** (share of relevant found),
  **precision@k** (share of top k that's relevant), **MRR** (how high the first relevant one is), **nDCG** (rank
  quality, rewarding relevant items near the top).
- Generation metrics: **faithfulness** (every claim supported by the retrieved context), **answer relevance**
  (it answers the question), **correctness** against a reference answer, and the "I don't know" rate on
  unanswerable questions.
- **LLM-as-judge** scales grading but has biases. Give it a rubric, ask for reasons, check it against human
  labels on a sample, and keep the judge prompt and model fixed between runs.

**3 gotchas**

- Measuring only end-to-end "looks good" on five questions you wrote while building it.
- Golden sets built from the same chunks you're testing, then re-chunking: the chunk ids no longer exist. Label pages, or re-map.
- A judge model that's the same as the answering model, grading its own homework generously.

**3 interview one-liners**

- *How do you evaluate RAG?* Golden set; retrieval metrics (recall@k, MRR) and generation metrics (faithfulness, relevance), per stage.
- *Faithfulness versus correctness?* Faithful: supported by the context. Correct: true. A faithful answer from a stale page is wrong.
- *What's recall@k?* The fraction of relevant items that appear in the top k results.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

A RAG system is a **two-stage factory**: one machine picks parts (retrieval), the next assembles the product
(generation). Quality control inspects **both** stations. If you only inspect finished products, you know
something's wrong but not which machine to fix. Golden sets are your inspection checklist; metrics are the
measurements; running them on every change is how you notice a machine drifting.

## Building the golden set

- **Source**: real user questions (logs, support tickets), anonymized, plus questions you write for known gaps.
- **Labels**: for each question, the page ids (more stable than chunk ids) that contain the answer; a short
  reference answer; and a tag like `code`, `follow-up`, `unanswerable`, `multi-part`.
- **Size**: start with 30 to 50 and grow it from every bug report. A small, honest set beats a big synthetic one.
- **Synthetic questions**: a model can write questions from your chunks to bootstrap coverage. Review them;
  they tend to copy the document's wording, which flatters vector search.

## Retrieval metrics

For one question with ranked results `retrieved` and the set `relevant`:

| Metric | Formula | Answers |
|---|---|---|
| Hit rate@k | 1 if any relevant id is in the top k | "did we find anything useful?" |
| Recall@k | relevant in top k / total relevant | "how much of the evidence did we find?" |
| Precision@k | relevant in top k / k | "how much prompt space is wasted?" |
| Reciprocal rank | 1 / rank of the first relevant (0 if none) | "how high is the first good one?" Averaged: **MRR** |
| nDCG@k | DCG / ideal DCG, where DCG = sum of rel / log2(rank + 1) | "is the ranking good overall?", 0 to 1 |

Average each over all questions. Report per tag too: "recall@5 is 0.92 overall but 0.40 on error codes" tells
you to add keyword search.

## Generation metrics

- **Faithfulness (groundedness)**: split the answer into claims; for each, check whether the retrieved context
  supports it. Score = supported claims / all claims. Catches hallucination, not stale sources.
- **Answer relevance**: does the answer address the question (rather than something nearby)? The electric-bike
  answer from lesson D7 was faithful to its source and irrelevant to the question.
- **Correctness**: compare with the reference answer (exact match for facts like numbers; a judge for prose).
- **Refusal behaviour**: on unanswerable questions, the share answered with "I don't know" (higher is better);
  on answerable ones, the share wrongly refused (lower is better).

An **LLM judge** prompt for faithfulness looks like this (illustration):

```text
<context> ...the retrieved sources... </context>
<claim> The deposit is released when the bike is returned undamaged. </claim>
Is the claim fully supported by the context? Reply with JSON: {"supported": true|false, "reason": "..."}
```

Use a schema, one claim per request or a list of claims in one request, a capable model that's different from
the answering model when you can, and spot-check it against your own judgement on 20 to 50 items before
trusting it. Judges like longer answers and their own style; keep rubrics concrete.

**Tools.** RAGAS packages these ideas (faithfulness, answer relevancy, context precision and recall) as
ready-made metrics; DeepEval and Promptfoo run evals as tests. They save time, but every LLM-graded metric
costs model calls on every run, and their APIs change often, so check the current docs. "Evals in CI" in module F
shows how to run them on every change. The metrics in this lesson are plain Python and free.

## Worked example: metrics and a claim check

```python
import math

def recall_at_k(retrieved, relevant, k):
    return len(set(retrieved[:k]) & set(relevant)) / len(relevant)

def reciprocal_rank(retrieved, relevant):
    return next((1 / rank for rank, d in enumerate(retrieved, 1) if d in relevant), 0.0)

def ndcg_at_k(retrieved, relevant, k):
    dcg = sum(1 / math.log2(rank + 1) for rank, d in enumerate(retrieved[:k], 1) if d in relevant)
    ideal = sum(1 / math.log2(rank + 1) for rank in range(1, min(len(relevant), k) + 1))
    return dcg / ideal

golden = [
    {"q": "When is my deposit released?", "relevant": {"deposit"}, "got": ["deposit", "refunds", "unlock"]},
    {"q": "How far can the electric bike go?", "relevant": {"battery"}, "got": ["unlock", "hire-prices", "battery"]},
    {"q": "What does E42 mean?", "relevant": {"unlock"}, "got": ["stations", "deposit", "accident"]},
]
for name, fn in [("recall@3", lambda g: recall_at_k(g["got"], g["relevant"], 3)),
                 ("MRR", lambda g: reciprocal_rank(g["got"], g["relevant"])),
                 ("nDCG@3", lambda g: ndcg_at_k(g["got"], g["relevant"], 3))]:
    print(name, round(sum(fn(g) for g in golden) / len(golden), 3))

def faithfulness(claims, context, supports):
    # supports(claim, context) -> bool: an LLM judge in real life, a stand-in here
    verdicts = [supports(c, context) for c in claims]
    return sum(verdicts) / len(verdicts) if verdicts else 1.0

def word_support(claim, context):            # crude stand-in: most of the claim's words appear in the context
    words = [w for w in claim.lower().split() if len(w) > 3]
    return sum(w in context.lower() for w in words) >= 0.8 * len(words)

context = "We hold a deposit of 50 euros. The hold is released when you return the bike undamaged."
claims = ["The deposit is 50 euros.", "The hold is released within one hour."]
print("faithfulness", faithfulness(claims, context, word_support))
```

```text
recall@3 0.667
MRR 0.444
nDCG@3 0.5
faithfulness 0.5
```

Recall says two of three questions found their page somewhere in the top 3; MRR and nDCG add that one of those
was only third. The faithfulness check flags "within one hour", which the context doesn't say. Real judges
replace `word_support`; the bookkeeping stays the same.

## Evaluate on every change

Store the golden set in the repo. Run the retrieval metrics (free and fast) on every change to chunking,
embeddings, filters or ranking; run the LLM-graded metrics before releases. Keep a table of results per run, so
"we switched to 400-token chunks" comes with "recall@5 went from 0.84 to 0.91".

## Common mistakes

- Only end-to-end spot checks, so a retrieval regression looks like "the model got worse".
- Labelling chunk ids, then changing the chunker and silently scoring zero.
- Averages only: a fine overall number can hide a category that's completely broken.
- Trusting an LLM judge without checking it against human labels.
- No unanswerable questions in the set, so the system is never rewarded for saying "I don't know".
- Tuning on the same small set until it's perfect: you've fitted the test. Keep some questions aside.

## Interview questions

**1. How would you evaluate a RAG system?**
Build a golden set of real questions with relevant pages and reference answers. Measure retrieval (hit rate,
recall@k, MRR, nDCG) and generation (faithfulness, answer relevance, correctness, refusal behaviour) separately,
sliced by question type, and track them per change.

**2. Explain recall@k, precision@k and MRR.**
Recall@k: the fraction of relevant items found in the top k. Precision@k: the fraction of the top k that is
relevant. MRR: the mean over questions of 1/rank of the first relevant result.

**3. What is faithfulness and how do you measure it?**
Whether every claim in the answer is supported by the retrieved context. Split the answer into claims and check
each against the context, usually with an LLM judge using a strict rubric and structured output.

**4. What are the risks of LLM-as-judge?**
Bias towards longer or self-similar answers, inconsistency between runs and prompts, and cost. Mitigate with
concrete rubrics, structured verdicts with reasons, a different model from the generator, and calibration
against human labels.

**5. Retrieval recall is 0.95 but users complain about wrong answers. Where do you look?**
At generation: faithfulness, the prompt (rules, ordering, budget), conflicting or stale sources, and answer
relevance. Also check that the golden set reflects what users actually ask.

## Predict the output

```python
retrieved = ["x", "a", "c", "b"]
relevant = {"a", "b", "c"}
print(round(len(set(retrieved[:3]) & relevant) / len(relevant), 2))
print(next(1 / r for r, d in enumerate(retrieved, 1) if d in relevant))
print(sum(d in relevant for d in retrieved[:2]) / 2)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.67
0.5
0.5
```

Recall@3: `a` and `c` are in the top 3, `b` isn't: 2 of 3. The first relevant item is at rank 2, so the reciprocal
rank is 0.5. Precision@2: one of the first two is relevant.
