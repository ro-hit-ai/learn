# RAG in production: failure modes, freshness and access

## 5-minute revision card

**Key rules**

- Most RAG failures are **retrieval** failures. Debug in order: what was asked, **what was retrieved**, what the
  prompt contained, what the model wrote.
- Keep the index **fresh**: an ingestion job hashes each document and re-embeds **only what changed**, deletes
  chunks of removed documents, and rebuilds everything when the **embedding model changes**.
- **Access control lives in retrieval**: the filter comes from the logged-in user on the server, is applied
  before ranking, and never depends on the prompt or the model.
- **Cache** embeddings by (model, text hash); cache the stable prompt prefix with prompt caching; consider caching
  answers to frequent questions, keyed with the user's access level.
- **Log** every request: question, rewritten query, retrieved ids and scores, filters, answer, citations, latency,
  cost. You can't fix what you can't see.

**3 gotchas**

- A page changed from public to staff, but the index still says public, because ingestion hashed only the text.
- A new embedding model for new chunks only. Old and new vectors are incomparable.
- An answer cache keyed by question only, serving a staff answer to a customer.

**3 interview one-liners**

- *Most common RAG failure?* The answer isn't in the retrieved chunks.
- *How do you keep RAG fresh?* Incremental, hash-based ingestion with deletes, plus dates in metadata and filters.
- *How do you do per-user permissions in RAG?* Filter in the vector search by attributes from the authenticated user.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

A RAG system in production is a **library that never closes**: books arrive, get revised and get withdrawn every
day; some rooms are staff-only; and readers complain when the catalogue points at a book that's no longer on
the shelf. The work isn't the clever search; it's keeping the catalogue exactly in step with the shelves and the
door rules.

## The failure modes

| Failure | Stage | Symptom | First fix to try |
|---|---|---|---|
| Missing content | data | "I don't know", or a guess, for a reasonable question | add the content; track unanswered questions |
| Not retrieved | retrieval | right page exists but isn't in the top k | hybrid search, query rewriting, better chunks, bigger k + reranking |
| Vocabulary mismatch | retrieval | "how far" doesn't find "range" | real embeddings, multi-query, HyDE, synonyms |
| Exact codes missed | retrieval | E42, LB-200, names | keyword search (BM25 or full text) |
| Bad chunk boundaries | chunking | half a table, an answer split across chunks | structure-aware chunking, overlap, contextual headers |
| Stale or conflicting sources | data, ranking | the 2024 price is quoted | delete archived pages; date metadata; prefer newest |
| Retrieved but not used | generation | the right source is in the prompt, the answer ignores it | fewer, better sources; best first; clearer rules |
| Wrong or bad citations | generation | `[7]` with 4 sources; citation doesn't support the claim | citation validation; faithfulness checks |
| Injection through documents | data, generation | a "community tip" changes the bot's behaviour | treat sources as data; filter user content; no tools in RAG |
| Access leak | retrieval | a customer sees staff-only text | server-side filters; tests that assert it never happens |
| Embedding mismatch | indexing | quality drops sharply after an upgrade | re-embed everything with one model; record the model per index |
| Silent ingestion failure | operations | new pages never appear | job alerts; document counts per run |

## Debugging one bad answer

1. **The question.** Is it answerable from your content? Was a follow-up rewritten sensibly?
2. **The retrieved chunks.** Is the right page in the top k? If not, it's a retrieval problem: stop looking at
   the prompt. Check the filters, then the scores, then try the keyword search.
3. **The prompt.** Was the right chunk included, or cut by the budget? Did a stale or conflicting source sit
   above it?
4. **The answer.** Did it use the right source? Are the citations valid and supportive?

Log enough to replay all four for any request. Then add the question to the golden set (lesson D11) so the fix
stays fixed.

## Freshness: incremental ingestion

- **Hash everything that goes into the store**: text, title, section, access level, date. A change of access
  level must trigger a re-index as surely as a text edit.
- **Delete before re-adding**: a shorter page has fewer chunks, and leftovers would linger forever.
- **Delete removed documents**: compare the current document ids with the last run's manifest.
- **Embedding model change = new index**: build the new index alongside the old one, switch reads when it's
  complete and evaluated, then drop the old one (a blue-green switch). Never mix models in one index.
- **Dates as metadata**: show them in sources, filter archived content out, and prefer newer pages when they
  conflict.

## Access control

The safest pattern: every chunk carries access attributes (`access`, `tenant_id`, `team`), the server builds the
filter from the **authenticated user**, and the filter is applied **inside the search** (pre-filter or
iterative scan). Then a staff-only chunk can't reach a customer's prompt, whatever the question says. Tests
assert exactly that (lesson D7's `test_staff_pages_never_reach_a_customer_prompt`). For many tenants, a
separate index or partition per tenant is simpler and safer still.

## Caching and cost

- **Embedding cache** keyed by (model, hash of text): unchanged chunks never cost twice; re-runs are free.
- **Prompt caching** (module C) for the fixed system prompt and rules.
- **Answer cache** for frequent questions, keyed by the normalized question **plus the access level and index
  version**, and cleared when the index changes.
- Most of the per-question cost is the LLM call; embedding the question and searching are cheap. Fewer, better
  sources lower the cost of every answer.

## Worked example: `ingest.py`

```python
# ingest.py: keep the store in step with the documents, and re-embed only what changed.
import hashlib
import json

import numpy as np

from chunks import chunk_doc


def content_hash(doc: dict) -> str:
    """Everything that ends up in the store. A change of access level must re-index the page too."""
    keys = ("title", "text", "section", "access", "updated")
    return hashlib.sha256(json.dumps({k: doc[k] for k in keys}, sort_keys=True).encode()).hexdigest()


class EmbeddingCache:
    """Remembers vectors by (model, text), so unchanged chunks are never embedded twice."""

    def __init__(self, embedder):
        self.embedder, self.vectors, self.hits, self.misses = embedder, {}, 0, 0

    def embed(self, texts: list[str]) -> np.ndarray:
        keys = [(self.embedder.model, hashlib.sha256(t.encode()).hexdigest()) for t in texts]
        missing = list(dict.fromkeys(k for k in keys if k not in self.vectors))
        if missing:
            todo = {k: t for k, t in zip(keys, texts)}
            for key, vector in zip(missing, self.embedder.embed([todo[k] for k in missing], kind="document")):
                self.vectors[key] = vector
        self.misses += len(missing)
        self.hits += len(keys) - len(missing)
        return np.vstack([self.vectors[k] for k in keys])


def sync(store, cache: EmbeddingCache, docs: list[dict], manifest: dict) -> dict:
    """manifest = {"model": ..., "docs": {doc_id: hash}} from the last run; updated in place.
    Returns what happened, for the job's log."""
    report = {"added": 0, "updated": 0, "deleted": 0, "unchanged": 0}
    if manifest.get("model") != cache.embedder.model:          # new model: old vectors are meaningless now
        for doc_id in list(manifest.get("docs", {})):
            store.delete_doc(doc_id)
        manifest.clear()
        manifest.update({"model": cache.embedder.model, "docs": {}})
    known = manifest["docs"]
    current = {doc["id"] for doc in docs}
    for doc in docs:
        digest = content_hash(doc)
        if known.get(doc["id"]) == digest:
            report["unchanged"] += 1
            continue
        report["updated" if doc["id"] in known else "added"] += 1
        store.delete_doc(doc["id"])                             # the page may now have fewer chunks
        chunks = chunk_doc(doc)
        store.upsert(chunks, cache.embed([c["text"] for c in chunks]))
        known[doc["id"]] = digest
    for doc_id in [d for d in known if d not in current]:
        store.delete_doc(doc_id)
        del known[doc_id]
        report["deleted"] += 1
    return report


def access_filter(user: dict) -> dict:
    """Built from the logged-in user on the server, never from the question or the model."""
    return {"access": ["public", "staff"]} if user.get("role") == "staff" else {"access": ["public"]}
```

```python
# test_ingest.py
import copy

from corpus import DOCS
from embed import FakeEmbedder
from ingest import EmbeddingCache, access_filter, sync
from store import MemoryStore


def fresh():
    return MemoryStore(256), EmbeddingCache(FakeEmbedder()), {}, copy.deepcopy(DOCS)


def test_first_run_adds_everything_second_run_does_nothing():
    store, cache, manifest, docs = fresh()
    assert sync(store, cache, docs, manifest)["added"] == len(docs)
    calls = cache.embedder.calls
    assert sync(store, cache, docs, manifest) == {"added": 0, "updated": 0, "deleted": 0, "unchanged": len(docs)}
    assert cache.embedder.calls == calls                      # nothing was embedded again


def test_editing_one_page_re_embeds_only_its_new_text():
    store, cache, manifest, docs = fresh()
    sync(store, cache, docs, manifest)
    misses = cache.misses
    deposit = next(d for d in docs if d["id"] == "deposit")
    deposit["text"] = deposit["text"].replace("50 euros", "60 euros")
    assert sync(store, cache, docs, manifest)["updated"] == 1
    assert cache.misses - misses == 1                         # only the changed chunk; the other came from the cache
    texts = [meta["text"] for _, meta in store.rows.values()]
    assert any("60 euros" in t for t in texts) and not any("50 euros" in t for t in texts)


def test_deleted_pages_leave_the_store():
    store, cache, manifest, docs = fresh()
    sync(store, cache, docs, manifest)
    report = sync(store, cache, [d for d in docs if d["id"] != "forum-post"], manifest)
    assert report["deleted"] == 1
    assert all(meta["doc_id"] != "forum-post" for _, meta in store.rows.values())


def test_changing_access_re_indexes_the_page():
    store, cache, manifest, docs = fresh()
    sync(store, cache, docs, manifest)
    next(d for d in docs if d["id"] == "refunds")["access"] = "staff"
    assert sync(store, cache, docs, manifest)["updated"] == 1
    assert {m["access"] for _, m in store.rows.values() if m["doc_id"] == "refunds"} == {"staff"}


def test_new_embedding_model_rebuilds_everything():
    store, cache, manifest, docs = fresh()
    sync(store, cache, docs, manifest)
    cache.embedder.model = "fake-256-v2"
    assert sync(store, cache, docs, manifest)["added"] == len(docs)
    assert manifest["model"] == "fake-256-v2"


def test_access_filter():
    assert access_filter({"role": "customer"}) == {"access": ["public"]}
    assert access_filter({}) == {"access": ["public"]}
    assert access_filter({"role": "staff"}) == {"access": ["public", "staff"]}
```

The `manifest` is the job's memory between runs. Save it as JSON next to a file-based index, or keep it in a
`documents` table next to the `chunks` table in Postgres, updated in the same transaction as the chunks.

## When this goes wrong in production: the index that emptied itself

> **Invented example.** The company and all numbers are made up. The technical cause is real, and `sync` above has this weakness too.

**What happened.** On Tuesday morning the help bot answers "I can't find that in our pages" to 7 of 10 questions. On Monday it was 1 of 20.
Nobody has released anything. The nightly ingestion job is green.

**The first idea, and why it was wrong.** "The new model version is worse." Two hours went into the prompt. A look at the
retrieved ids would have taken one minute: for most questions, the right page wasn't in the index at all.

**The cause.** The pages come from another system, 200 at a time. That night, the export stopped after the first 200 of 1,840 pages, without
an error. For the job, a page that isn't in the list is a deleted page. So it did exactly what it was written to do, and deleted 1,640 pages.

**The fix.** A job that deletes needs a limit, and somebody to ask when it's passed:

```python
def check_deletes(known, current, limit=0.10):
    """Stop before anything is deleted if too many pages have vanished at once."""
    gone = [doc_id for doc_id in known if doc_id not in current]
    if known and len(gone) / len(known) > limit:
        raise RuntimeError(f"{len(gone)} of {len(known)} pages are missing. Is the export complete?")
    return gone

pages = {f"page-{n}" for n in range(1840)}
print(len(check_deletes(pages, pages - {"page-7"})))        # 1: a normal day
try:
    check_deletes(pages, {f"page-{n}" for n in range(200)})
except RuntimeError as err:
    print(err)      # 1640 of 1840 pages are missing. Is the export complete?
```

Call it at the **start** of `sync`, before the first change. And keep yesterday's index until today's has passed the golden set.

**What would have shown it earlier?** An alarm on two numbers: pages in the index, and the share of "I can't find that" answers. "The job is
green" only means that it didn't crash.

**Your turn.** A really big clean-up will also trigger the limit. How should a person say "yes, this is right", without switching the check off for ever?

## Common mistakes

- Re-embedding the whole collection every night "to be safe": slow, costly, and it hides real failures.
- Forgetting deletes, so withdrawn pages keep answering questions.
- Access filters built from request parameters the client controls.
- No per-request logs of retrieved ids, so every complaint means guessing.
- Caching answers without the user's access level in the key.
- Treating the first launch as the end: content, users and models change, so the golden set and metrics run forever.

## Interview questions

**1. What are the most common RAG failure modes?**
Missing content, relevant chunks not retrieved, poor chunk boundaries, stale or conflicting sources, retrieved
context ignored by the model, invalid or unsupported citations, prompt injection through documents, and access
leaks. Retrieval failures are the most frequent.

**2. A user says the bot gave a wrong answer. How do you investigate?**
Pull the request's log: the question and rewrite, the retrieved chunks and scores, the prompt, the answer and
citations. Decide whether retrieval or generation failed, fix that stage, and add the question to the golden set.

**3. How do you keep a RAG index up to date?**
A scheduled or event-driven ingestion job that hashes documents (including metadata), re-chunks and re-embeds
only changed ones, deletes chunks of changed and removed documents, and rebuilds into a new index when the
embedding model changes.

**4. How do you enforce document permissions in RAG?**
Store access attributes on every chunk, build the filter on the server from the authenticated user, apply it
inside the vector search, never in the prompt, and test that restricted content can't be retrieved.

**5. How would you reduce the cost of a busy RAG system?**
Cache embeddings and frequent answers (keyed by access level and index version), use prompt caching for the
fixed prefix, send fewer and better chunks after reranking, use a smaller model where evaluation allows, and skip
the model when retrieval finds nothing.

## Predict the output

```python
import hashlib
import json

def content_hash(doc):
    keys = ("text", "access")
    return hashlib.sha256(json.dumps({k: doc[k] for k in keys}, sort_keys=True).encode()).hexdigest()[:8]

a = {"text": "Refunds in 5 days.", "access": "public"}
b = {"access": "public", "text": "Refunds in 5 days."}
c = {"text": "Refunds in 5 days.", "access": "staff"}
print(content_hash(a) == content_hash(b), content_hash(a) == content_hash(c))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True False
```

`sort_keys=True` makes the JSON identical whatever order the keys were written in, so `a` and `b` hash the same.
Changing only the access level changes the hash, so the page gets re-indexed with its new permission.
