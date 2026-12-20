# System design: RAG for millions of documents

## 5-minute revision card

**Key rules**

- Begin with questions and numbers: how many documents, how many users, how fresh, who may see what?
- Two separate systems: **ingestion** (slow, in the background) and **answering** (fast, for the user).
- Access rights are checked inside the search, with data that's kept fresh.
- Every chunk has a version of its document and of the embedding model.
- Say how you'd measure it before they ask.

**3 gotchas**

- Deleted documents that still answer questions.
- Changing the embedding model without a second index.
- "We'll use Kafka, Redis and Kubernetes" before you know how many questions per second there are.

**3 interview one-liners**

- *What's the biggest cost?* Usually the model's tokens at question time, not the embeddings or the storage.
- *How fresh is it?* Name a time: "a change can be found after five minutes", and say how you measure it.
- *Where does it fail first?* In the data: bad parsing, duplicates, old versions.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

A **big library with two entrances**. At the back, trucks bring books all day: they're unpacked, labelled and put on shelves. At the front, people ask questions and want an answer in seconds. If the trucks use the front door, nobody gets in.

## A plan for 45 minutes

| Minutes | Topic |
|---|---|
| 0 to 7 | questions and numbers |
| 7 to 12 | the big picture: two paths on one drawing |
| 12 to 35 | go deeper where they ask: usually access rights, freshness, quality |
| 35 to 45 | what fails, what it costs, what you'd build first |

## Worked example: "Design a question assistant for a company with 5 million documents"

### 1. Questions

Who asks? (20,000 employees, 50,000 questions a day.) Which documents? (Wiki, PDF, mail archive.) How fresh? (Minutes for rights, an hour for text.) How fast? (First words after 2 seconds.) What's a wrong answer worth? (Annoying in the canteen menu, expensive in contracts.)

### 2. Numbers

```text
5 million documents * 10 chunks                 = 50 million chunks
50 million * 1,024 numbers * 4 bytes            = 205 GB of vectors, about 300 GB with the graph
50,000 questions a day / 86,400 s               = 0.6 per second, in peaks perhaps 6
each question: 4,000 tokens in, 300 out         = 200 million tokens in a day
```

What do you see? **Six questions per second is little.** The size of the index is the challenge, not the traffic. Stored as 8-bit numbers the vectors need a quarter, with a small loss that you measure.

### 3. Ingestion

```text
sources -> "changed" events -> queue -> parse -> chunk -> embed -> index
                                  |-> failed three times: a separate list that a person looks at
```

- **Only what changed**: a hash for each document, as in your P3.
- **Safe to repeat**: the id of a chunk comes from document, version and number. Running it twice doesn't create doubles.
- **Deletes are events too.** And once a night, compare the list of sources with the index.
- **The first load** is a project of its own. 3,000 tokens for each document with 10% overlap are 16.5 billion tokens. At $0.02 per million that's $330, so time and rate limits matter more than money.

### 4. Answering

```text
question -> who is it, which groups? -> rewrite if it follows an earlier question
  -> vector and keyword search, each with the access filter -> join -> rerank 50 down to 8
  -> prompt with sources -> stream the answer -> check the citations -> log
```

### 5. Access rights

The part where good and average answers differ.

- Store the **groups** that may read a document with each chunk. A user's groups come from the login. Search only where they meet.
- **No groups means nobody**, not everybody.
- Rights change without a change of the text. So a change of rights must reach the index quickly, and must not need new embeddings.
- For very sensitive sources, ask the source system again before you show a result.
- Caches need the same care: an answer for one group must not be served to another.

### 6. A new embedding model

Vectors of two models can't be mixed. Build a second index in the background, run your questions on both, switch over, and keep the old one for a week.

### 7. Quality and operation

- 200 to 500 real questions with the right document: recall@k for each source, and answers rated by a judge that you compared with people.
- Watch: searches without a result, refused answers, thumbs down, age of the cited documents.
- Cost: shorter context saves the most. Then prompt caching, and a smaller model for easy questions.

### 8. What first?

One source, 10,000 documents, Postgres with pgvector, 50 test users. It answers the real question: is it useful? Say this at the end. It shows you'd not build for five million on the first day.

## Common mistakes

- Drawing boxes for 30 minutes without one number.
- Filtering by rights after the search. The best 10 are all forbidden, and the user sees nothing.
- Naming a product when they ask for an idea. First "an approximate index with filters", then the name.
- Forgetting PDF tables, scans and duplicates. Half the work is there.

## Interview questions

**1. Why not just use a model with a huge context?**
Five million documents don't fit into any. And every question would pay for all the text. Search also gives sources and respects rights. For one long contract I'd use the long context.

**2. One vector database or Postgres?**
For up to some millions of chunks, Postgres with pgvector, because rights, text and vectors are in one place. At 50 million I'd test both with our filters. Filters are where systems differ most.

**3. A user left a project an hour ago. Can they still find its documents?**
Their groups are read from the login for each request, so the next question already uses the new ones. For documents whose rights changed, the event must arrive within minutes, and we have an alarm for delays.

**4. The answers got worse last week. How do you search?**
First what changed: model, prompt, index, sources. Then run the golden set on both versions, with recall and answer quality apart. If recall fell, look at the new documents and at parsing.

**5. How do you keep the cost down?**
Fewer and better chunks in the prompt, a cached start of the prompt, a small model for simple questions, and a budget per team with a report.

## Predict the output

```python
chunks = 5_000_000 * 10
print(round(chunks * 1024 * 4 / 1e9), "GB")
print(round(chunks * 1024 * 1 / 1e9), "GB")
print(round(50_000 / 86_400, 1), "per second")

user = {"all", "sales"}
print([bool(user & set(g)) for g in (["sales", "hr"], ["hr"], [])])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
205 GB
51 GB
0.6 per second
[True, False, False]
```

One byte instead of four makes the index four times smaller. A document with no group matches nobody, and that's the safe default.
