# Loading and chunking documents

## 5-minute revision card

**Key rules**

- Embed **chunks**, not whole documents. One vector for a long page averages many topics into a vague one.
- Typical chunks are **200 to 800 tokens**. Smaller chunks match questions precisely but lose context; bigger
  ones carry context but match loosely and fill the prompt faster.
- **Overlap** (10 to 20 percent) repeats a little text across the boundary, so a fact split across two chunks
  still appears whole in one.
- Split on **structure first**: headings, then paragraphs, then sentences, and only cut mid-sentence as a last
  resort. That's what a **recursive** splitter does.
- Every chunk keeps **metadata**: document id, title, heading path, page number, date, access level. You'll need
  it for filters, citations and deletes.

**3 gotchas**

- Chunking a PDF's raw text with page headers, footers and hyphenated line breaks still in it.
- Losing the heading: a chunk that says "It costs 7 euros per hour" without saying *what* costs that.
- Measuring size in characters for one model and tokens for another. Pick one unit and stick to it.

**3 interview one-liners**

- *Why chunk?* So each vector stands for one idea, and the prompt only gets the relevant part.
- *What does overlap fix?* Facts that straddle a chunk boundary.
- *What's a recursive splitter?* Try the biggest separator (paragraphs) first; only split smaller pieces further when they're still too long.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

Chunking is **cutting a book into index cards**. Each card should hold one complete idea and say where it came
from ("Chapter 3 > Prices, page 12"). Cards that are too small ("7 euros per hour.") are useless on their own;
cards that are too big (a whole chapter) are hard to match to a question. The search can only ever return
cards, so the quality of the cards caps the quality of the answers.

## Loading: get clean text plus metadata

| Source | How (Python) | Watch out for |
|---|---|---|
| Plain text, Markdown | `Path(p).read_text(encoding="utf-8")` | Keep headings: they're your best chunk boundaries and labels |
| HTML | an HTML parser such as BeautifulSoup, keeping `h1`-`h3` and `p` | Menus, footers and cookie banners repeated on every page |
| PDF | `pypdf`: `PdfReader(path).pages[i].extract_text()` | Running headers, page numbers, broken hyphenation, tables flattened into word soup, scanned pages with no text at all |
| Office files, slides | dedicated loaders, or convert to PDF/Markdown first | Speaker notes and hidden text |

```python
# Not run in this course's checks: needs `pip install pypdf` and a PDF of your own.
from pypdf import PdfReader

reader = PdfReader("handbook.pdf")
pages = [{"doc_id": "handbook", "page": n, "text": page.extract_text() or ""}
         for n, page in enumerate(reader.pages, 1)]
empty = [p["page"] for p in pages if not p["text"].strip()]
print(f"{len(pages)} pages, {len(empty)} without text (scanned? they need OCR)")
```

Keep the **page number** on PDF chunks: "see page 12" is a citation a user can check. Some model APIs can also
read a PDF directly (module C), which is handy for one document but doesn't replace an index for thousands.

## Three ways to chunk

**1. Fixed size with overlap.** Count words (or tokens) and cut every N, stepping back by the overlap. Simple and
predictable, but it cuts through sentences and headings.

**2. Recursive.** Split on the biggest separator first (blank lines between paragraphs), then, for any piece
still too long, on the next one (line breaks, then sentence ends, then spaces). Pieces that are small enough are
merged back together up to the limit. This keeps paragraphs and sentences whole whenever possible, and it's
the sensible default.

**3. By structure.** Split Markdown or HTML at headings, and keep the **heading path** ("Billing > Refunds") as
metadata, and often also at the start of the chunk text. Long sections are then split recursively.

Two more ideas you'll hear about:

- **Contextual headers**: prepend the document title and heading path to each chunk before embedding
  ("Hire prices > Electric bikes: It costs 7 euros per hour"). Cheap, and it fixes many "what does *it* refer
  to" misses. The lab's `chunks.py` does this.
- **Semantic chunking**: cut where consecutive sentences' embeddings drift apart. It can help with long
  unstructured text, but costs an embedding per sentence; try it only if your evaluation shows a gain.

## Choosing a size

There's no universal best. Start with around 300 to 500 tokens and 10 to 15 percent overlap, then **measure**
with your own questions (lesson D11). Short FAQ-style answers like smaller chunks; legal clauses and
step-by-step instructions need bigger ones. Also check the embedding model's input limit: `all-minilm` reads
512 tokens, so anything longer is cut off silently.

## Worked example: fixed-size and heading chunks

```python
def fixed_chunks(text, size=8, overlap=2):
    words = text.split()
    step = size - overlap
    return [" ".join(words[i:i + size]) for i in range(0, max(len(words) - overlap, 1), step)]

text = "The LB-200 costs 7 euros per hour. The battery lasts about 60 km in eco mode. Never remove it yourself."
for chunk in fixed_chunks(text):
    print(repr(chunk))
```

```text
'The LB-200 costs 7 euros per hour. The'
'hour. The battery lasts about 60 km in'
'km in eco mode. Never remove it yourself.'
```

The overlap repeats two words ("hour. The", "km in") across each boundary. Notice that the first two chunks
end mid-sentence and the second starts with half of one, which is exactly what recursive splitting avoids.

```python
def split_markdown(md):
    chunks, path, lines = [], [], []

    def flush():
        body = "\n".join(lines).strip()
        if body:
            chunks.append({"heading": " > ".join(path), "text": body})
        lines.clear()

    for line in md.splitlines():
        if line.startswith("#"):
            flush()
            level = len(line) - len(line.lstrip("#"))
            path[level - 1:] = [line.lstrip("#").strip()]   # replace this level and everything below it
        else:
            lines.append(line)
    flush()
    return chunks

doc = "# Billing\nPrices are per hour.\n## Refunds\nFaulty bikes are free.\n# App\nScan the QR code."
for c in split_markdown(doc):
    print(c)
```

`path[level - 1:] = [...]` is the trick: a level-2 heading replaces the old level-2 heading and drops any
level-3 one under it, so the path always matches where you are in the document.

## Common mistakes

- One chunk per whole document "to keep context". Retrieval then can't find the specific paragraph.
- Tiny chunks (one sentence) without a contextual header: "It is free." matches nothing useful.
- No overlap with fixed-size chunks, so the key sentence is split in two halves that each make no sense.
- Dropping metadata during chunking, then being unable to filter by access level or cite a page.
- Ignoring the embedding model's input limit: the end of long chunks is silently cut off.
- Re-chunking with new settings but keeping old chunks in the index. Delete a document's chunks before adding new ones.

## Interview questions

**1. How do you choose a chunk size?**
Start around 300 to 500 tokens with some overlap, keep it under the embedding model's input limit, then
compare a few sizes on a set of real questions with known answers, measuring retrieval recall.

**2. Why use overlap, and what does it cost?**
It keeps facts that cross a boundary intact in at least one chunk. The cost is more chunks (more storage and
embedding) and some duplicate text in the prompt.

**3. What is recursive chunking?**
Split by the largest natural separator first, then only split oversized pieces by smaller separators, merging
small pieces back up to the limit. Sentences and paragraphs stay whole whenever possible.

**4. What metadata should every chunk carry?**
A stable chunk id, the document id, title and heading path, page or URL, updated date and access level. These
support filters, citations, freshness and deleting a document's chunks when it changes.

**5. What goes wrong when you chunk PDFs?**
Repeated headers and footers, broken hyphenation, multi-column text read in the wrong order, flattened tables
and scanned pages without text. Clean the text, keep page numbers, and inspect a sample by eye.

## Predict the output

```python
def fixed_chunks(words, size, overlap):
    step = size - overlap
    return [words[i:i + size] for i in range(0, max(len(words) - overlap, 1), step)]

w = list("abcdefg")
print(fixed_chunks(w, 3, 1))
print(len(fixed_chunks(w, 4, 0)), len(fixed_chunks(w, 4, 2)))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[['a', 'b', 'c'], ['c', 'd', 'e'], ['e', 'f', 'g']]
2 3
```

With size 3 and overlap 1, each chunk starts 2 letters after the last, so `c` and `e` appear twice. More
overlap means more chunks for the same text: 2 chunks without overlap, 3 with an overlap of 2.
