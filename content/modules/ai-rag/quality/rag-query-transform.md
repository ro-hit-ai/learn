# Query transformation: better questions in, better chunks out

## 5-minute revision card

**Key rules**

- Users ask short, vague, follow-up questions ("and the electric one?"). The **search query** doesn't have to be
  the user's exact words.
- **Follow-up rewriting**: turn "and the electric one?" plus the conversation into "How much does the LB-200
  electric bike cost per day?" before searching. Essential for chat.
- **Multi-query**: ask the model for 2 to 4 rephrasings, search with all of them, fuse with RRF. Finds passages
  that use different words.
- **HyDE** (hypothetical document embeddings): have the model write a short fake answer and search with it,
  because answers look more like documents than questions do.
- **Routing**: choose a filter (section, product, year) from a fixed list with a schema enum. A bad or unsure
  answer means **no filter**, never a wrong one.

**3 gotchas**

- Using the HyDE text, or the rewritten query, as the answer. They're only for searching.
- Routing with a free-text reply, then filtering on a section that doesn't exist and returning nothing.
- Adding a model call (300 ms to 2 s) before every search without measuring the gain.

**3 interview one-liners**

- *Why rewrite follow-ups?* "What about the electric one?" has no searchable content without the conversation.
- *What is HyDE?* Embed a model-written hypothetical answer instead of the question.
- *What does multi-query fix?* Vocabulary mismatch between how users ask and how documents are written.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

A good reference librarian doesn't type your exact words into the catalogue. They **translate**: "the thing
from before" becomes the actual product name; "how far does it go" becomes "battery range"; and they think about
which shelf to look on. Query transformation is that translation step, done by a model before the search.

## Four transformations

| Technique | Input to search | Extra model calls | Helps when |
|---|---|---|---|
| Follow-up rewrite | one standalone question | 1 (only when there's history) | chat, pronouns, "and the other one?" |
| Multi-query | the question plus 2 to 4 rephrasings | 1, plus one embedding request for all | users' words differ from the documents' |
| HyDE | question plus a short hypothetical answer | 1 | short questions; documents written as statements |
| Routing | a metadata filter | 1 (or rules, for free) | clear sections, products, years, languages |
| Decomposition | several simple sub-questions | 1 | "compare X and Y", questions with two parts (assignment) |

All of them can use a **small, cheap model** with a low `max_tokens`: the output is a few words.

## Fail safe, every time

Each transformation in `query.py` has a fallback that leaves search working: no history means no request;
an empty or very long rewrite falls back to the original question; bad JSON from multi-query gives just the
original; routing returns **no filter** unless the answer is a known section. Always keep the **original
question** in the set of queries; the model's rephrasings are additions, not replacements.

And never let routing choose **access** filters. Which pages a user may see comes from the logged-in user on
the server (lesson D12), not from a model reading the question.

## Worked example: `query.py`

```python
# query.py: improve the question before searching. Rewrite follow-ups, ask several ways, route by section.
import json

SECTIONS = ["billing", "app", "bikes", "safety", "any"]


def rrf(rankings: list[list[str]], k: int = 60) -> list[str]:
    """Reciprocal rank fusion: an id ranked high in many lists wins. Only ranks matter, not scores."""
    scores: dict[str, float] = {}
    for ranking in rankings:
        for rank, id_ in enumerate(ranking, 1):
            scores[id_] = scores.get(id_, 0.0) + 1 / (k + rank)
    return sorted(scores, key=lambda i: (-scores[i], i))


def rewrite_followup(client, history: list[dict], question: str) -> str:
    """'And for the electric one?' -> 'How much does the electric bike cost per day?'"""
    if not history:
        return question
    transcript = "\n".join(f"{m['role']}: {m['content']}" for m in history[-6:])
    reply = client.complete([{"role": "user", "content": f"<conversation>\n{transcript}\n</conversation>\n"
                              f"Follow-up: {question}\n\nRewrite the follow-up as one standalone search question. "
                              "Reply with the question only."}], max_tokens=60)
    text = reply.text.strip()
    return text if 0 < len(text) <= 300 else question


QUERIES_SCHEMA = {"type": "object", "properties": {"queries": {"type": "array", "items": {"type": "string"}}},
                  "required": ["queries"], "additionalProperties": False}


def multi_query(client, question: str, n: int = 3) -> list[str]:
    """The original question plus up to n rephrasings with different words."""
    reply = client.complete([{"role": "user", "content": f"Write {n} different search queries for: {question}\n"
                              "Use other words for the key terms."}], schema=QUERIES_SCHEMA, max_tokens=150)
    try:
        extra = [q.strip() for q in json.loads(reply.text)["queries"] if isinstance(q, str) and q.strip()]
    except (ValueError, KeyError, TypeError):
        extra = []
    return list(dict.fromkeys([question] + extra))[: n + 1]


def hyde(client, question: str) -> str:
    """Hypothetical document: write a fake answer and search with it, because answers look like documents."""
    reply = client.complete([{"role": "user", "content": "Write two sentences that a bike-hire help page might "
                              f"contain to answer: {question}"}], max_tokens=100)
    return f"{question}\n{reply.text.strip()}"


ROUTE_SCHEMA = {"type": "object", "properties": {"section": {"type": "string", "enum": SECTIONS}},
                "required": ["section"], "additionalProperties": False}


def route(client, question: str) -> dict | None:
    """Pick a metadata filter. 'any' or a bad reply means no filter, never a wrong one."""
    reply = client.complete([{"role": "user", "content": f"Which help-centre section answers: {question}"}],
                            schema=ROUTE_SCHEMA, max_tokens=20)
    try:
        section = json.loads(reply.text)["section"]
    except (ValueError, KeyError, TypeError):
        return None
    return {"section": section} if section in SECTIONS and section != "any" else None


def search_many(store, embedder, queries: list[str], k: int = 4, where: dict | None = None):
    """Embed all queries in one request, search with each, fuse the rankings."""
    vectors = embedder.embed(queries, kind="query")
    best, rankings = {}, []
    for vector in vectors:
        hits = store.search(vector, k=k * 2, where=where)
        rankings.append([h.id for h in hits])
        for h in hits:
            if h.id not in best or h.score > best[h.id].score:
                best[h.id] = h
    return [best[i] for i in rrf(rankings)[:k]]
```

```python
# test_query.py
import json

import pytest

from chunks import chunk_all
from corpus import DOCS
from embed import FakeEmbedder
from llm import FakeLLM
from query import hyde, multi_query, route, rrf, rewrite_followup, search_many
from store import MemoryStore


@pytest.fixture
def setup():
    emb = FakeEmbedder()
    chunks = chunk_all(DOCS)
    store = MemoryStore(256)
    store.upsert(chunks, emb.embed([c["text"] for c in chunks]))
    return store, emb


def test_rrf():
    assert rrf([["a", "b", "c"], ["b", "c", "a"]]) == ["b", "a", "c"]
    assert rrf([["x"], []]) == ["x"]


def test_no_history_means_no_request():
    client = FakeLLM()
    assert rewrite_followup(client, [], "When is my deposit released?") == "When is my deposit released?"
    assert client.requests == []


def test_rewrite_followup_uses_the_conversation():
    client = FakeLLM(["How much does the LB-200 electric bike cost per day?"])
    history = [{"role": "user", "content": "How much is a standard bike per day?"},
               {"role": "assistant", "content": "18 euros per day [1]."}]
    assert "LB-200" in rewrite_followup(client, history, "And the electric one?")
    assert "18 euros" in client.requests[0]["messages"][0]["content"]


def test_multi_query_keeps_the_original_first_and_survives_bad_json():
    good = FakeLLM([json.dumps({"queries": ["electric bike range km", "battery distance", "electric bike range km"]})])
    assert multi_query(good, "How far can the electric bike go?") == [
        "How far can the electric bike go?", "electric bike range km", "battery distance"]
    assert multi_query(FakeLLM(["oops"]), "q") == ["q"]


def test_hyde_returns_question_plus_fake_passage():
    text = hyde(FakeLLM(["The battery gives about 60 km of range."]), "How far can it go?")
    assert text.startswith("How far can it go?") and "60 km" in text


def test_route():
    assert route(FakeLLM(['{"section": "billing"}']), "refund?") == {"section": "billing"}
    assert route(FakeLLM(['{"section": "any"}']), "hello") is None
    assert route(FakeLLM(['{"section": "internal"}']), "codes") is None
    assert route(FakeLLM(["billing"]), "refund?") is None


def test_multi_query_finds_what_one_query_missed(setup):
    store, emb = setup
    before = emb.calls
    one = search_many(store, emb, ["How far can the electric bike go?"], k=3)
    many = search_many(store, emb, ["How far can the electric bike go?", "electric bike battery range km"], k=3)
    assert "battery#0" not in [h.id for h in one]
    assert "battery#0" in [h.id for h in many]
    assert emb.calls - before == 2                            # one embedding request per search_many call
```

The last test is the point of the lesson in one check: the fake embedder misses the battery page for "How far
can the electric bike go?", and adding one rephrasing ("electric bike battery range km") brings it into the
top 3. With a real model, `multi_query` writes those rephrasings for you. All the queries are embedded in **one**
request, and the per-query searches are fused with the same `rrf` as in lesson D8.

## Is it worth it?

Each transformation adds a model call before retrieval: hundreds of milliseconds to seconds, plus cost. Typical
good practice:

- **Always** rewrite follow-ups in a chat (only when there's history).
- Add multi-query or HyDE **when your evaluation shows vocabulary misses** (lesson D11), and compare recall@k with
  and without.
- Prefer **rules** for routing when they're obvious (a product code in the question), and a model only for the rest.
- Run independent calls **in parallel** (multi-query generation and the plain search can start together).

## Common mistakes

- Replacing the user's question with the model's version instead of adding to it.
- Showing the HyDE passage to the user. It's invented text.
- Free-text routing ("I think this is about billing") parsed with `in`.
- Letting the model choose permission filters.
- Transforming every query with a large model: slow and expensive for a few words of output.
- No tests for the fallback paths, so a provider hiccup breaks search entirely.

## Interview questions

**1. How do you handle follow-up questions in a RAG chatbot?**
Rewrite the follow-up into a standalone question using the recent conversation, with a small model, then search
with that. Skip the rewrite when there's no history.

**2. What is HyDE and when does it help?**
The model writes a hypothetical answer and you embed that instead of (or alongside) the question. It helps when
short questions don't resemble the declarative text of documents. It can mislead when the guess is wrong, so
keep the original query too.

**3. Explain multi-query retrieval.**
Generate several rephrasings, retrieve for each, and fuse with reciprocal rank fusion. It raises recall when
users and documents use different vocabulary, at the cost of one extra model call and more searches.

**4. How would you route queries to the right index or filter?**
Rules where they're reliable, otherwise a small model choosing from a fixed enum via structured output, with
"any" and invalid answers mapping to no filter. Never route on permissions.

**5. How do you decide whether a query transformation is worth its latency?**
Measure retrieval recall@k and answer quality on an evaluation set with and without it, alongside p95 latency
and cost per question, and keep it only where the gain is real.

## Predict the output

```python
queries = ["How far can it go?", "battery range", "How far can it go?", "range km", "battery range"]
unique = list(dict.fromkeys(queries))
print(unique)
print(unique[:3])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['How far can it go?', 'battery range', 'range km']
['How far can it go?', 'battery range', 'range km']
```

`dict.fromkeys` removes duplicates and keeps first-seen order, which is how `multi_query` keeps the original
question first. Three unique queries remain, so the cut to 3 changes nothing.
