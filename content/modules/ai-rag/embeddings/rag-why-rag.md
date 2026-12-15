# Why RAG: the pipeline end to end

## 5-minute revision card

**Key rules**

- A model only knows its training data and what's in the request. Your help centre, contracts and last week's
  tickets aren't in its training data.
- **RAG** (retrieval-augmented generation): find the few passages that matter, put them in the prompt, and ask
  the model to answer **only from them**, with citations.
- **Long context** (paste everything) works when the material is small and fits comfortably; prompt caching
  makes repeats cheap. RAG wins when it doesn't fit, changes often, or users may only see some of it.
- **Fine-tuning** changes style, format and behaviour. It's a poor way to add facts: it's costly to update and
  can't cite a source.
- The pipeline has an **offline** half (load, chunk, embed, index) and an **online** half (embed the question,
  retrieve, maybe rerank, build the prompt, generate, check citations).

**3 gotchas**

- Blaming the model for a wrong answer when retrieval never found the right passage. Look at what was retrieved first.
- Building RAG for 20 pages that fit in one prompt.
- Forgetting permissions: retrieval must only search what this user is allowed to read.

**3 interview one-liners**

- *What is RAG?* Retrieve relevant passages, give them to the model as context, generate a grounded, cited answer.
- *RAG or fine-tuning for company knowledge?* RAG: it stays fresh, it can cite, and it respects permissions.
- *Most common RAG failure?* Retrieval: the right passage isn't in the top k.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

RAG is an **open-book exam**. The model is a bright student who hasn't read your company's handbook. You can't
hand them all 10,000 pages, so a librarian (retrieval) picks the five most useful pages, and the student
answers from those pages, saying which page each fact came from. If the librarian picks the wrong pages, even
the best student fails. Most of this module is about being a better librarian.

## Four ways to give a model your knowledge

| Approach | How | Good for | Weak at |
|---|---|---|---|
| Long context | Put all the documents in the prompt | Small, stable sets (a contract, a manual under ~100 pages) | Cost per request, slower replies, quality drops when the useful part is buried |
| RAG | Search, then put only the best passages in the prompt | Large or changing collections, citations, per-user permissions | Retrieval mistakes, more moving parts |
| Fine-tuning | Train the model further on examples | Tone, format, a narrow task done the same way every time | Adding or updating facts, citing sources |
| Tools / live APIs | Let the model call a search or database (module C tool calling) | Live data: order status, stock, today's prices | Needs an API for each source |

These combine. A support bot might use RAG for the help centre, a tool for order status, and a fixed system
prompt that's cached.

**A quick cost check.** 300 help pages of about 500 tokens each is 150,000 tokens. Sending all of it with every
question at $0.10 per million input tokens (the small model in module C) is $0.015 per question, before
caching. RAG sends maybe 2,000 tokens: $0.0002. At 10,000 questions a day that's $150 against $2 a day, and the
smaller prompt is faster too. With only 20 pages, the difference wouldn't be worth the extra moving parts.

## The pipeline

**Offline (when documents change):**

1. **Load**: read pages, Markdown, PDFs; keep the title, URL, date and access level.
2. **Chunk**: split into passages of a few hundred tokens (lesson D3).
3. **Embed**: one vector per chunk (lesson D1).
4. **Index**: store vectors plus metadata so search is fast and filterable (lessons D4 to D6).

**Online (for every question):**

5. **Transform the query** (optional): rewrite follow-ups, add synonyms (lesson D10).
6. **Retrieve**: vector search, often plus keyword search, with filters such as access level (D6, D8).
7. **Rerank** (optional): score the top 20 to 50 more carefully and keep the best few (D9).
8. **Build the prompt**: numbered sources, rules, the question (D7).
9. **Generate and check**: the answer must cite sources that exist; otherwise say "I don't know" (D7).

And around it all: **evaluation** (D11) and **production concerns** such as freshness, access and failure modes (D12).

## Worked example: RAG in one screen

No embeddings yet, just word overlap, so you can see the whole flow:

```python
import re

DOCS = [
    ("deposit", "We hold a deposit of 50 euros. It is released when you return the bike undamaged."),
    ("battery", "The LB-200 battery gives about 60 km of range in eco mode."),
    ("unlock", "Scan the QR code on the handlebar. Error E42 means the bike has no signal."),
]

def words(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))

def retrieve(question, k=2):
    q = words(question)
    scored = sorted(DOCS, key=lambda doc: -len(q & words(doc[1])))
    return [doc for doc in scored[:k] if q & words(doc[1])]

def build_prompt(question, passages):
    sources = "\n".join(f'<source id="{n}">{text}</source>' for n, (_, text) in enumerate(passages, 1))
    return f"Answer only from the sources and cite them like [1].\n{sources}\nQuestion: {question}"

question = "When is the deposit released?"
print(build_prompt(question, retrieve(question)))
```

Look at what it retrieved: source 2, the battery page, got in only because it shares the word "the" with the
question. Raw word overlap can't tell important words from filler, which is why real systems use BM25 (lesson
D8) and embeddings. The model call is the easy part (module C); everything before it decides whether the answer
can be right.

## Common mistakes

- Reaching for a vector database before checking whether everything fits in a cached prompt.
- Fine-tuning to "teach facts", then finding the facts are stale next month and uncitable.
- Retrieving across all documents and relying on the prompt to say "don't show staff pages". Filter in search.
- Judging the system by a few demo questions instead of a test set (lesson D11).
- Treating the retrieved text as trusted. Documents can contain instructions (prompt injection, module C).

## Interview questions

**1. Why do LLMs need RAG for company data?**
The model's knowledge stops at its training data and doesn't include private documents. RAG supplies the
relevant passages at question time, so answers are current, specific and citable.

**2. When would you not build RAG?**
When the material is small enough to send whole (with prompt caching), when the data is live and better
fetched through an API tool, or when the task is about style rather than knowledge.

**3. Why is fine-tuning a poor way to add knowledge?**
It's expensive to repeat for every change, it doesn't reliably recall specific facts, it can't say where an
answer came from, and it can't apply per-user permissions.

**4. Walk through a RAG pipeline.**
Offline: load, chunk, embed and index documents with metadata. Online: embed the question, retrieve with
filters, optionally rerank, build a prompt with numbered sources, generate, then check the citations.

**5. A RAG bot gave a wrong answer. How do you debug it?**
Look at the retrieved chunks first. If the right passage wasn't retrieved, fix chunking, the query, the
embeddings or the search. If it was retrieved but the answer is wrong, fix the prompt, the ordering or the model.

## Predict the output

```python
import re

def words(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))

docs = {"deposit": "Deposit of 50 euros, released on return.",
        "battery": "Battery range is 60 km.",
        "refunds": "Refunds are paid back to the card."}
for q in ["deposit released?", "money back?", "range in km"]:
    best = max(docs, key=lambda d: len(words(q) & words(docs[d])))
    print(q, "->", best, len(words(q) & words(docs[best])))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
deposit released? -> deposit 2
money back? -> refunds 1
range in km -> battery 2
```

"money back?" only matches "refunds" through the word "back": luck, not understanding. Keyword overlap can't
tell that "money back" means "refund". Embeddings can, which is why the next lessons use them.
