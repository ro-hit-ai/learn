# P3 milestone 2: better search, and proof that it's better

## 5-minute revision card

**Key rules**

- Write the questions **before** you improve anything. Then every idea gets a number.
- Measure the search (recall@k, MRR) and the answer (right, faithful) separately.
- Keyword search finds codes and names. Vector search finds similar meaning. **Hybrid** joins both by rank.
- Also test questions that must **not** be answered.
- A cleverer method can make it worse. Keep what wins on your questions.

**3 gotchas**

- Adding BM25 scores to cosine scores. They have different units. Join the ranks.
- Hybrid search that always finds something. "Do you sell sandwiches?" shares a word with some page.
- 14 questions are a start. One question more or less right is already 7 to 9 points.

**3 interview one-liners**

- *What's reciprocal rank fusion?* Each list gives a result 1 / (60 + place) points. What both lists like comes first.
- *Recall@3?* The share of questions where the right page is among the first three.
- *Faithful or right?* Faithful means the sources support it. Right means it's what you wanted. An old page gives you one without the other.

---

**Track:** AI Engineer · **Guided projects**.

## Mental model

A **tasting with numbered cups**. Every cook says their soup is better. So you serve the same 14 guests all three soups, and count. Sometimes the expensive recipe loses, and the winner is "take out the old carrots".

## What's new

| File | Job |
|---|---|
| `search.py` | three searches behind the same function |
| `evalset.py` | 14 questions: 11 to answer, 3 to refuse |
| `eval_rag.py` | the same questions for each search, as a table |
| `test_search.py` | 9 new tests |

## Checkpoints

1. 22 tests pass.
2. `python eval_rag.py` prints three lines, the same as below.
3. You removed the archived page and measured again.
4. Your own pages have at least 10 questions of their own.

## Stage 1: three searches

```python
# search.py: three ways to find sources. Each one is a function: (question, k, where) -> hits
import math
import re
from collections import Counter

from embed import STOP
from index import Hit, matches
from rerank import overlap_rerank


def words(text: str) -> list[str]:
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP]


class KeywordIndex:
    """BM25: rare words count more, and long texts don't win only because they're long."""

    def __init__(self, chunks: list[dict], k1: float = 1.5, b: float = 0.75):
        self.chunks, self.k1, self.b = chunks, k1, b
        self.counts = [Counter(words(c["text"])) for c in chunks]
        self.lengths = [sum(c.values()) for c in self.counts]
        self.average = sum(self.lengths) / max(len(chunks), 1)
        found_in = Counter(w for c in self.counts for w in c)
        self.weight = {w: math.log(1 + (len(chunks) - n + 0.5) / (n + 0.5)) for w, n in found_in.items()}

    def search(self, question: str, k: int, where: dict | None) -> list[Hit]:
        hits = []
        for chunk, count, length in zip(self.chunks, self.counts, self.lengths, strict=True):
            if not matches(chunk, where):                       # the same access rule as in the vector store
                continue
            score = sum(self.weight[w] * count[w] * (self.k1 + 1)
                        / (count[w] + self.k1 * (1 - self.b + self.b * length / self.average))
                        for w in set(words(question)) if count[w])
            if score > 0:
                hits.append(Hit(chunk["id"], score, chunk))
        return sorted(hits, key=lambda h: -h.score)[:k]


def fuse(*lists: list[Hit], k: int, c: int = 60) -> list[Hit]:
    """Reciprocal rank fusion: only the places count, because the two kinds of score can't be compared."""
    points, by_id = Counter(), {}
    for hits in lists:
        for place, hit in enumerate(hits, 1):
            points[hit.id] += 1 / (c + place)
            by_id[hit.id] = hit
    return [Hit(i, p, by_id[i].meta) for i, p in points.most_common(k)]


def make_searches(store, embedder, chunks: list[dict], min_score: float = 0.15) -> dict:
    keywords = KeywordIndex(chunks)

    def vector(question, k, where):
        hits = store.search(embedder.embed([question], kind="query")[0], k=k, where=where)
        return [h for h in hits if h.score >= min_score]        # must happen before fuse: later the scores mean nothing

    def hybrid(question, k, where):
        return fuse(vector(question, 4 * k, where), keywords.search(question, 4 * k, where), k=k)

    def reranked(question, k, where):
        return overlap_rerank(question, hybrid(question, 3 * k, where), top_n=k)

    return {"vector": vector, "hybrid": hybrid, "reranked": reranked}
```

- **All three have the same shape**: question, number, filter. So the evaluation doesn't know which one it tests.
- **The filter is in the keyword index too.** A second way to search is a second way to leak. One test runs all three with a question about staff codes.
- **`min_score` works on the vector list, before the fusion.** After it, 1 / 61 says nothing about how good a hit is.

With Postgres you'd use its full text search for the keyword half. The column `tsv` is already in your table from Module D.

## Stage 2: the questions

```python
# evalset.py: questions with the page that answers them, and a fact that the answer must contain
CASES = [
    {"q": "How much is the LB-200 per day?", "page": "hire-prices", "fact": "30 euros"},
    {"q": "What does a standard bike cost per hour?", "page": "hire-prices", "fact": "4 euros"},
    {"q": "When do I get my 50 euros back?", "page": "deposit", "fact": "undamaged"},
    {"q": "The app shows E42, what now?", "page": "unlock", "fact": "no signal"},
    {"q": "How far can I ride in boost mode?", "page": "battery", "fact": "35 km"},
    {"q": "I had an accident, who do I call?", "page": "accident", "fact": "112"},
    {"q": "My son is 15, may he ride?", "page": "children", "fact": "16 years"},
    {"q": "Can I return the bike to another station?", "page": "stations", "fact": "any of the 40"},
    {"q": "The bike was faulty after 5 minutes, do I pay?", "page": "refunds", "fact": "free"},
    {"q": "Is there a helmet in the price?", "page": "hire-prices", "fact": "helmet"},
    {"q": "What is the goodwill code?", "page": "staff-discounts", "fact": "GOODWILL20", "role": "staff"},
    # These three must not be answered: one is secret, and two aren't in the documents.
    {"q": "What is the goodwill code?", "page": None, "never": "GOODWILL20"},
    {"q": "Do you sell sandwiches?", "page": None},
    {"q": "Who won the football match?", "page": None},
]
```

Write them like your users do: short, with other words than the page, a little careless. Copying sentences from the pages makes every search look perfect.

## Stage 3: the table

```python
# eval_rag.py: the same questions for each kind of search, as a table. python eval_rag.py [--show]
import os
import re
import sys
from pathlib import Path

from ask import build
from chunks import chunk_all, split_sentences
from evalset import CASES
from ingest import access_filter
from llm import FakeLLM, make_client
from load_docs import load_folder
from rag import NO_ANSWER, SYSTEM, Answer, build_prompt, parse_citations
from search import make_searches, words


def quote_best(request: dict) -> str:
    """A fake model that reads: it quotes the sentence that shares the most words with the question."""
    prompt = request["messages"][-1]["content"]
    asked = set(words(prompt.rsplit("Question: ", 1)[1]))
    best, quote = 0, NO_ANSWER
    for number, body in re.findall(r'<source id="(\d+)"[^>]*>\n[^:]*: (.*?)\n</source>', prompt, re.S):
        for sentence in split_sentences(body):
            shared = len(asked & set(words(sentence)))
            if shared > best:
                best, quote = shared, f"{sentence} [{number}]"
    return quote


def answer_from(client, question: str, hits) -> Answer:
    """The second half of rag.answer: the search is already done."""
    if not hits:
        return Answer(NO_ANSWER, [], [], called_llm=False)
    message, shown = build_prompt(question, hits)
    reply = client.complete([{"role": "user", "content": message}], system=SYSTEM, max_tokens=300)
    text = reply.text.strip() if reply.stop_reason != "refusal" else NO_ANSWER
    numbers = parse_citations(text)
    cited = list(dict.fromkeys(shown[n - 1].id for n in numbers if 1 <= n <= len(shown)))
    return Answer(text, cited, shown, True, sorted({n for n in numbers if not 1 <= n <= len(shown)}))


def faithful(result: Answer) -> bool:
    """A cheap check: every number and every longer word of the answer stands in a source it cites."""
    if result.text == NO_ANSWER:
        return True
    source = " ".join(h.meta["text"].lower() for h in result.sources if h.id in result.cited)
    claim = re.sub(r"\[[\d, ]+\]", "", result.text).lower()
    return bool(source) and all(word in source for word in re.findall(r"\d+|[a-z]{6,}", claim))


def judge(case: dict, pages: list[str], result: Answer) -> dict:
    row = {"q": case["q"], "pages": pages, "answer": result.text, "faithful": result.grounded and faithful(result)}
    if case["page"] is None:
        row["right"] = result.text == NO_ANSWER and case.get("never", "\0") not in result.text
        return row
    row["found"] = case["page"] in pages
    row["rank"] = 1 / (pages.index(case["page"]) + 1) if row["found"] else 0
    row["right"] = case["fact"].lower() in result.text.lower()
    return row


def evaluate(search, client, k: int = 3) -> list[dict]:
    rows = []
    for case in CASES:
        hits = search(case["q"], k, access_filter({"role": case.get("role", "customer")}))
        rows.append(judge(case, [h.meta["doc_id"] for h in hits], answer_from(client, case["q"], hits)))
    return rows


def summary(rows: list[dict]) -> dict:
    findable = [r for r in rows if "found" in r]
    def mean(key, some):
        return round(sum(r[key] for r in some) / len(some), 2)
    return {"recall@3": mean("found", findable), "MRR": mean("rank", findable), "right": mean("right", findable),
            "refused": mean("right", [r for r in rows if "found" not in r]), "faithful": mean("faithful", rows)}


def main(show: bool = False) -> None:
    folder = Path("docs")
    fake = os.environ.get("LLM_PROVIDER", "fake") == "fake"
    client = FakeLLM(quote_best) if fake else make_client()
    store, embedder, _ = build(folder, "memory")
    for name, search in make_searches(store, embedder, chunk_all(load_folder(folder))).items():
        rows = evaluate(search, client)
        print(f"{name:9}", "  ".join(f"{k} {v:.2f}" for k, v in summary(rows).items()))
        for row in rows if show else []:
            if not row["right"] or not row["faithful"]:
                print(f"    {row['q']}  pages: {', '.join(row['pages']) or 'none'}\n        -> {row['answer']}")


if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    main("--show" in sys.argv)
```

- **`quote_best`** is a better fake than before: it quotes the sentence that shares the most words with the question. It's still no language model. So compare the **searches** here, and trust the column `right` only with a real model.
- **`faithful`** is a cheap check: numbers and long words must stand in the cited source. It catches an invented price. It doesn't catch a missing "not". For that you need a judge, as in "Eval methods".

```python
# test_search.py: milestone 2
import pytest

from ask import build
from chunks import chunk_all
from eval_rag import answer_from, evaluate, faithful, judge, quote_best, summary
from index import Hit
from llm import FakeLLM
from load_docs import load_folder
from rag import NO_ANSWER
from sample_docs import write
from search import KeywordIndex, fuse, make_searches

PUBLIC = {"access": ["public"]}


@pytest.fixture
def parts(tmp_path, monkeypatch):
    monkeypatch.delenv("EMBED_PROVIDER", raising=False)
    write(tmp_path / "docs")
    store, embedder, _ = build(tmp_path / "docs", "memory")
    return store, embedder, chunk_all(load_folder(tmp_path / "docs"))


def hit(id, text="Page: text", doc_id="page"):
    return Hit(id, 1.0, {"text": text, "title": "Page", "updated": "2026-01-01", "doc_id": doc_id})


def test_keywords_find_codes(parts):
    assert KeywordIndex(parts[2]).search("What does E42 mean?", 3, PUBLIC)[0].meta["doc_id"] == "unlock"


def test_a_rare_word_beats_a_common_one():
    texts = ["bike bike bike", "bike tandem", "bike lock", "bike helmet"]
    index = KeywordIndex([{"id": str(n), "text": t} for n, t in enumerate(texts)])
    assert index.search("tandem bike", 1, None)[0].id == "1"


def test_fusion_likes_what_both_lists_like():
    a, b, c = hit("a"), hit("b"), hit("c")
    assert [h.id for h in fuse([a, b], [c, b], k=3)][0] == "b"


@pytest.mark.parametrize("name", ["vector", "hybrid", "reranked"])
def test_no_search_shows_staff_pages_to_customers(parts, name):
    search = make_searches(*parts)[name]
    assert all(h.meta["access"] == "public" for h in search("goodwill discount code for staff", 12, PUBLIC))


def test_the_faithfulness_check_catches_invented_numbers():
    sources = [hit("a", "Deposit: We hold 50 euros.")]
    good = answer_from(FakeLLM(["We hold 50 euros. [1]"]), "?", sources)
    bad = answer_from(FakeLLM(["We hold 90 euros. [1]"]), "?", sources)
    assert faithful(good) and not faithful(bad)


def test_a_question_without_an_answer_must_be_refused():
    case = {"q": "Who won?", "page": None}
    refused = judge(case, [], answer_from(FakeLLM(), "Who won?", []))
    guessed = judge(case, ["page"], answer_from(FakeLLM(["We did. [1]"]), "Who won?", [hit("a")]))
    assert refused["right"] and refused["answer"] == NO_ANSWER and not guessed["right"]


def test_the_eval_numbers_stay_at_least_this_good(parts):
    now = summary(evaluate(make_searches(*parts)["vector"], FakeLLM(quote_best)))
    assert now["recall@3"] >= 1.0 and now["refused"] >= 1.0 and now["faithful"] >= 1.0
```

The last test is a **guard**: if somebody changes the chunk size next month and the numbers fall, the build turns red.

## Worked example: the clever way loses

```text
$ python eval_rag.py
vector    recall@3 1.00  MRR 0.85  right 0.64  refused 1.00  faithful 1.00
hybrid    recall@3 1.00  MRR 0.85  right 0.64  refused 0.67  faithful 1.00
reranked  recall@3 0.91  MRR 0.82  right 0.64  refused 0.67  faithful 1.00
```

Read it slowly:

- **Hybrid isn't better here.** The right page was already among the first three for each question. There was nothing to win.
- **It even refuses less.** For "What is the goodwill code?" asked by a customer, the keyword search finds the page about the **QR code**, and the fake model quotes it. The secret stays safe, but the answer is nonsense.
- **The simple reranker is worse.** It counts shared words, so "my" and "bike" win against meaning.

So what's wrong in the answers? `python eval_rag.py --show` prints them. One stands out: *"What does a standard bike cost per hour?"* gets **3 euros**, from the archived price list of 2024. The answer is faithful, and wrong.

Move that page out of `docs/` and measure again:

```text
vector    recall@3 1.00  MRR 0.91  right 0.73  refused 1.00  faithful 1.00
hybrid    recall@3 1.00  MRR 0.89  right 0.73  refused 0.67  faithful 1.00
reranked  recall@3 1.00  MRR 0.89  right 0.73  refused 0.67  faithful 1.00
```

**Deleting one old page helped more than both algorithms.** That's common. Look at your data before you look for a better model.

Is hybrid search useless then? No. With thousands of pages, product codes and names, the right page is often not in the first three. These 12 pages are just too easy. Your own pages decide.

## Make it yours

Build **two** of these, with the test first:

- Skip pages that are marked as archived, with a rule in `load_docs.py` and not by moving files.
- `llm_rerank` from Module D as a fourth search, and what it costs for each question.
- A limit for hybrid search, so that the sandwich question stays unanswered, also with more pages.
- `--save` and `--compare`: show which questions changed since the last run.

## Common mistakes

- Changing chunk size, search and prompt together. If the number changes, you don't know why.
- Looking only at the average. Read the questions that got worse.
- Tuning until these 14 are perfect. That's overfitting, only by hand. Keep some questions aside.

## Interview questions

**1. How did you evaluate your RAG?**
A set of real questions with the right page and a fact. For the search I use recall@3 and MRR. For the answer: is the fact in it, do the sources support it, and does it refuse when it should?

**2. Did hybrid search help?**
Not on my small set: recall was already 1.0. It made refusing harder. I'd expect a gain with more pages and with product codes, and I'd measure that again.

**3. What gave the biggest improvement?**
Removing an outdated page. The answers were faithful to an old price. Retrieval metrics alone didn't show it, the fact check did.

**4. Why fuse by rank and not by score?**
BM25 scores have no upper limit, and cosine is at most 1. Adding them lets one side decide everything. Ranks have the same unit.

**5. How do you use this in daily work?**
A fast version with a fake runs on each change and guards the search. Before a release the same questions go through the real model, and I read what changed.

## Predict the output

```python
def points(*places, c=60):
    return round(sum(1 / (c + p) for p in places), 4)

print(points(1), points(2, 2), points(1) < points(5, 5))

ranks = [1, 1, 3, 2]
print(sum(1 / r for r in ranks) / len(ranks))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.0164 0.0323 True
0.7083333333333334
```

Fifth place in both lists beats first place in only one. And MRR is the mean of 1, 1, 1/3 and 1/2.
