# P3 milestone 1: ask your own documents

## 5-minute revision card

**Key rules**

- A document without a title, a date and an access level isn't ready for the index.
- The access filter comes from the login and works **inside** the search, before the model sees anything.
- Every answer shows its sources, with the date.
- No source found: no model call, and an honest "I don't know".
- Index only what changed. A hash for each page tells you.

**3 gotchas**

- A typo in `access` that makes a secret page public. Refuse unknown values.
- Filtering after the search. You get too few results, or the secret was already in the prompt.
- The manifest says "indexed", but the database is empty. They must belong together.

**3 interview one-liners**

- *What are the steps of RAG?* Load, chunk, embed, store. Then: embed the question, search with a filter, build the prompt, answer with citations, check the citations.
- *How do you keep the index fresh?* Compare content hashes: add, update, delete, and leave the rest.
- *How do users trust it?* They can open the source.

---

**Track:** AI Engineer · **Guided projects**.

## Mental model

A **librarian with a card index**. Each book gets a card: title, shelf, date, and who may read it. You ask, the librarian finds the cards, brings only books you're allowed to see, and reads the answer to you **with the page number**. If there's no card, they say so, and don't invent a book.

## What you'll build

You put Markdown files in a folder and ask questions about them. First the help pages of the bike shop, then your own notes.

| Milestone | You get |
|---|---|
| 1 (this one) | a folder becomes an index, and answers come with sources |
| 2 | three kinds of search, measured with the same questions |

You built most parts in Module D. Here you join them into one program that works with files:

```text
docs-qa/
  llm.py                                            from llm-lab
  embed.py chunks.py index.py store.py rag.py       from rag-lab
  ingest.py rerank.py corpus.py                     from rag-lab
  sample_docs.py   load_docs.py   ask.py            new
  test_docs_qa.py                                   new: 13 tests
  docs/*.md                                         your pages
```

## Checkpoints

1. 13 tests pass, without a network and without a key.
2. `python ask.py "When is my deposit released?"` shows an answer with `deposit.md` as its source.
3. The question about the goodwill code works with `--staff`, and only then.
4. You asked three questions about **your own** pages.

## Stage 1: pages with facts about them

```python
# sample_docs.py: write the help pages of the bike shop as files, so you have a folder to index
from pathlib import Path

from corpus import DOCS


def write(folder: Path) -> int:
    folder.mkdir(exist_ok=True)
    for doc in DOCS:
        head = "\n".join(f"{key}: {doc[key]}" for key in ("title", "section", "access", "updated"))
        (folder / f"{doc['id']}.md").write_text(f"---\n{head}\n---\n{doc['text']}\n", encoding="utf-8")
    return len(DOCS)


if __name__ == "__main__":
    print(write(Path("docs")), "pages in docs/")
```

Each file starts with a small block, the **front matter**:

```text
---
title: Deposit
section: billing
access: public
updated: 2026-02-20
---
We hold a deposit of 50 euros on your card when a hire starts. ...
```

```python
# load_docs.py: a folder of Markdown files -> the documents that the rest of the pipeline expects
from datetime import date
from pathlib import Path

ACCESS = {"public", "staff"}


class BadDocument(Exception):
    pass


def parse(doc_id: str, raw: str) -> dict:
    """The lines between the two --- are facts about the page, the rest is its text."""
    lines = raw.lstrip("\ufeff").splitlines()
    if not lines or lines[0].strip() != "---" or "---" not in [line.strip() for line in lines[1:]]:
        raise BadDocument(f"{doc_id}: must start with a block between two --- lines")
    end = [line.strip() for line in lines].index("---", 1)
    meta = {}
    for line in lines[1:end]:
        key, colon, value = line.partition(":")
        if colon:
            meta[key.strip()] = value.strip()
    missing = [key for key in ("title", "section", "access", "updated") if not meta.get(key)]
    if missing:
        raise BadDocument(f"{doc_id}: missing {', '.join(missing)}")
    if meta["access"] not in ACCESS:                            # a typo must not make a page public
        raise BadDocument(f"{doc_id}: access must be public or staff")
    try:
        date.fromisoformat(meta["updated"])
    except ValueError:
        raise BadDocument(f"{doc_id}: updated must look like 2026-12-31") from None
    text = "\n".join(lines[end + 1:]).strip()
    if not text:
        raise BadDocument(f"{doc_id}: no text")
    return {"id": doc_id, "title": meta["title"], "section": meta["section"], "access": meta["access"],
            "updated": meta["updated"], "text": text}


def load_folder(folder: Path) -> list[dict]:
    files = sorted(folder.glob("*.md"))
    if not files:
        raise BadDocument(f"no .md files in {folder}")
    return [parse(f.stem, f.read_text(encoding="utf-8")) for f in files]
```

It's strict on purpose. A page with a mistake stops the import, with its name. A page that's quietly left out would only be noticed when a customer gets a wrong answer.

## Stage 2: the command

```python
# ask.py: python ask.py "When is my deposit released?" [--staff] [--store pg]
import argparse
import json
import os
import sys
from pathlib import Path

from embed import make_embedder
from ingest import EmbeddingCache, access_filter, sync
from llm import FakeLLM, make_client
from load_docs import BadDocument, load_folder
from rag import NO_ANSWER, answer, quote_first_source
from store import MemoryStore, PgStore


def build(folder: Path, kind: str, manifest_file: Path = Path("manifest.json")):
    """The store, filled with the newest version of the folder. Postgres remembers, memory starts empty each time."""
    embedder = make_embedder()
    dim = embedder.embed(["how long is a vector?"]).shape[1]
    if kind == "memory":
        store, manifest = MemoryStore(dim), {}
    else:
        store = PgStore(dim)
        manifest = json.loads(manifest_file.read_text(encoding="utf-8")) if manifest_file.exists() else {}
    report = sync(store, EmbeddingCache(embedder), load_folder(folder), manifest)
    if kind != "memory":
        manifest_file.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return store, embedder, report


def choose_client():
    if os.environ.get("LLM_PROVIDER", "fake") == "fake":
        return FakeLLM(quote_first_source)
    return make_client()


def show(result) -> str:
    """Never show an answer without its sources, or one with invented citations."""
    if not result.grounded:
        return f"{NO_ANSWER} (the model's answer had no valid source)"
    lines = [result.text]
    for number, hit in enumerate(result.sources, 1):
        if hit.id in result.cited:
            lines.append(f"  [{number}] {hit.meta['title']}, updated {hit.meta['updated']} ({hit.meta['doc_id']}.md)")
    return "\n".join(lines)


def main(argv: list[str] | None = None, client=None) -> int:
    parser = argparse.ArgumentParser(description="Ask your documents.")
    parser.add_argument("question")
    parser.add_argument("--docs", type=Path, default=Path("docs"))
    parser.add_argument("--staff", action="store_true", help="also search staff pages (in a real app: from the login)")
    parser.add_argument("--store", choices=("memory", "pg"), default="memory")
    args = parser.parse_args(argv)
    try:
        store, embedder, report = build(args.docs, args.store)
    except BadDocument as error:
        print(f"error: {error}", file=sys.stderr)
        return 1
    print("index:", report, file=sys.stderr)
    where = access_filter({"role": "staff" if args.staff else "customer"})
    print(show(answer(client or choose_client(), store, embedder, args.question, where=where)))
    return 0


if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    sys.exit(main())
```

- **`build`** uses `sync` from the lesson "RAG in production". In memory everything is new each time. With Postgres, only changed pages are embedded again.
- **`show`** is the last check. An answer without a valid source isn't shown, however good it sounds.
- **`--staff` is only for practice.** In a web app the role comes from the login. Nobody may choose it.

```python
# test_docs_qa.py: milestone 1, from the folder to the answer, with fakes
import pytest

from ask import build, main, show
from ingest import access_filter
from llm import FakeLLM
from load_docs import BadDocument, load_folder, parse
from rag import NO_ANSWER, answer, quote_first_source
from sample_docs import write

TEXT = "Call the desk: it keeps lost keys for 30 days."
PAGE = f"---\ntitle: Lost keys\nsection: app\naccess: public\nupdated: 2026-12-01\n---\n{TEXT}\n"


@pytest.fixture
def docs(tmp_path, monkeypatch):
    monkeypatch.delenv("EMBED_PROVIDER", raising=False)
    write(tmp_path / "docs")
    return tmp_path / "docs"


def ask(docs, question, role="customer", client=None):
    store, embedder, _ = build(docs, "memory")
    return answer(client or FakeLLM(quote_first_source), store, embedder, question, where=access_filter({"role": role}))


def test_a_page_becomes_a_document():
    page = parse("keys", PAGE)
    assert (page["id"], page["title"], page["access"]) == ("keys", "Lost keys", "public")
    assert page["text"].startswith("Call the desk: it")


@pytest.mark.parametrize("change, message", [
    (("access: public\n", ""), "missing access"), (("public", "pubic"), "public or staff"),
    (("2026-12-01", "yesterday"), "updated must"), (("---\n", ""), "two ---"), ((TEXT, ""), "no text")])
def test_a_bad_page_stops_with_its_name(change, message):
    with pytest.raises(BadDocument, match=f"keys.*{message}"):
        parse("keys", PAGE.replace(*change))


def test_every_sample_page_loads(docs):
    assert len(load_folder(docs)) == 12


def test_the_answer_names_its_source(docs):
    result = ask(docs, "When is my deposit released?")
    assert result.grounded and result.cited[0].startswith("deposit#")
    assert "Deposit, updated 2026-02-20 (deposit.md)" in show(result)


def test_a_new_page_can_be_found(docs):
    (docs / "keys.md").write_text(PAGE, encoding="utf-8")
    assert "30 days" in ask(docs, "Where are my lost keys?").text


def test_customers_never_reach_staff_pages(docs):
    question = "What is the goodwill discount code?"
    assert "GOODWILL20" in ask(docs, question, role="staff").text
    client = FakeLLM(quote_first_source)
    ask(docs, question, client=client)
    assert all("GOODWILL20" not in str(r) for r in client.requests)         # not even the model sees it


def test_nothing_found_means_no_call(docs):
    client = FakeLLM()
    assert ask(docs, "Zxqv wkrp?", client=client).text == NO_ANSWER and client.requests == []


def test_invented_citations_are_not_shown(docs):
    result = ask(docs, "When is my deposit released?", client=FakeLLM(["Tomorrow at noon [9]."]))
    assert "noon" not in show(result) and show(result).startswith(NO_ANSWER)


def test_the_command_works_and_reports_bad_folders(docs, tmp_path, capsys):
    assert main(["When is my deposit released?", "--docs", str(docs)], client=FakeLLM(quote_first_source)) == 0
    assert "[1] Deposit" in capsys.readouterr().out
    (tmp_path / "empty").mkdir()
    assert main(["Hi?", "--docs", str(tmp_path / "empty")]) == 1
```

## Worked example

```text
$ python ask.py "When is my deposit released?"
index: {'added': 12, 'updated': 0, 'deleted': 0, 'unchanged': 0}
We hold a deposit of 50 euros on your card when a hire starts. [1]
  [1] Deposit, updated 2026-02-20 (deposit.md)

$ python ask.py "What is the goodwill discount code?"
index: {'added': 12, 'updated': 0, 'deleted': 0, 'unchanged': 0}
I don't know.

$ python ask.py "What is the goodwill discount code?" --staff
index: {'added': 12, 'updated': 0, 'deleted': 0, 'unchanged': 0}
Staff can give a one-off 20 percent goodwill discount with code GOODWILL20 after a complaint. [1]
  [1] Staff discount codes, updated 2026-11-20 (staff-discounts.md)
```

The first answer has the right page, and the wrong sentence: the question was **when**. The fake model always quotes the first sentence of the best source. The search did its job. A real model reads all the sentences and would find "when you return the bike undamaged". In milestone 2 you measure these two things separately.

## With Postgres and pgvector (optional)

The program works without any database. If you have Postgres with pgvector from the lesson "Postgres and pgvector", the same command keeps the index there:

```text
# Not run in this course's checks: it needs a Postgres server with pgvector.
pip install "psycopg[binary]" pgvector
python ask.py "When is my deposit released?" --store pg
```

Ask twice. The second time the index line must say `'unchanged': 12`. If you empty the database, delete `manifest.json` too.

## Your own documents

Now the part that makes it yours. Take 10 to 20 pages you know well: course notes, a manual, rules of a club. Give each the four facts. **Check what you send**: with a real embedding or chat model, the text goes to that provider. With the fakes or Ollama it stays on your computer.

The fake embedder knows spelling, not meaning. It finds "deposit", and not "the money you hold". For real questions use `EMBED_PROVIDER=ollama` (a small model, 46 MB, plus Ollama itself), or a provider.

## Make it yours

Build **two** of these, with the test first:

- A warning under the answer if the newest cited page is older than a year.
- `.txt` files, or web pages you saved, as a second kind of input.
- `--show-search`: all hits with their scores, also the ones that weren't cited.
- A small web page or a FastAPI endpoint. Reuse the keys and limits from P2.

## Common mistakes

- Judging the search by reading the answer. Look at the hits first.
- One huge page. Its chunks all look the same to the search.
- Trusting the text of a page. The sample `forum-post` contains an instruction, and it's only data.

## Interview questions

**1. How do you make sure a customer never sees internal pages?**
The filter is built on the server from the login, and goes into the search itself. So the text never reaches the prompt. A test checks every request to the model.

**2. Why check citations if the prompt asks for them?**
The model can cite a source that doesn't exist. I accept only numbers of sources that were really shown.

**3. What's in your manifest?**
The name of the embedding model and a hash for each page. If the model changes, everything is embedded again, because vectors of two models can't be compared.

**4. Two pages disagree. What happens?**
The date is in the prompt, and the rule says newer wins. Better is to remove old pages from the index. In milestone 2 I measured how much that helps.

**5. Why not put all pages into the prompt?**
For 12 pages that works, and it would be simpler. It stops working with the number of pages, the cost per question, and different rights for different users.

## Predict the output

```python
line = "updated: 2026-12-01"
key, colon, value = line.partition(":")
print(key.strip(), value.strip())

known = {"a": "h1", "b": "h2"}
now = {"a": "h1", "b": "h9", "c": "h3"}
print([p for p in now if now[p] != known.get(p)], [p for p in known if p not in now])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
updated 2026-12-01
['b', 'c'] []
```

`b` changed and `c` is new, so both are embedded. Nothing was deleted, and `a` costs nothing.
