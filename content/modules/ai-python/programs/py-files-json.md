# Files, paths, JSON, JSONL and CSV

## 5-minute revision card

**Key rules**

- Open files with `with open(path, encoding="utf-8") as f:`. The file is closed when the block ends, even on errors.
- Modes: `"r"` read (default), `"w"` write (**empties the file first**), `"a"` append, `"x"` create only if new.
- `pathlib.Path`: `Path("data") / "notes.txt"`, `.read_text()`, `.write_text()`, `.exists()`, `.glob("*.json")`.
- `json.dumps(obj)` / `json.loads(text)` for strings; `json.dump(obj, f)` / `json.load(f)` for files.
- JSONL = one JSON object per line. It's how most LLM datasets, evaluation sets and logs are stored.

**3 gotchas**

- Forgetting `encoding="utf-8"`: on Windows the default can be another encoding, and non-English text breaks.
- `"w"` on the wrong file deletes its content. Write to a new file, then rename.
- JSON has no tuples, sets or dates. Tuples become lists; sets and datetimes raise `TypeError` unless you convert them.

**3 interview one-liners**

- *Why `with`?* It guarantees the file is closed (and the data flushed) even if an exception happens.
- *Read a 5 GB file?* Loop over the file object line by line; never `read()` it all.
- *JSON vs JSONL?* JSON is one document; JSONL is many small documents, one per line, so you can stream and append.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

A file is a **notebook in a locker**. `open` takes it out, `read` or `write` uses it, and closing puts it back.
If your program crashes while the notebook is out, someone else may find half-written pages. `with` is a
rule that the notebook **always** goes back in the locker, crash or not.

JSON is a **shipping label format**: any language can read it, but it only knows a few kinds of thing (objects,
arrays, strings, numbers, true/false, null). Before you ship, you turn your Python data into those kinds.

## Coming from JavaScript

| JavaScript (Node) | Python |
|---|---|
| `fs.readFileSync(p, "utf8")` | `Path(p).read_text(encoding="utf-8")` |
| `fs.writeFileSync(p, s)` | `Path(p).write_text(s, encoding="utf-8")` |
| `path.join("data", "a.txt")` | `Path("data") / "a.txt"` |
| `JSON.stringify(obj, null, 2)` | `json.dumps(obj, indent=2)` |
| `JSON.parse(text)` | `json.loads(text)` |
| `readline` stream | `for line in f:` |

## Reading and writing text

```python
from pathlib import Path

folder = Path("notes")
folder.mkdir(exist_ok=True)
path = folder / "today.txt"

path.write_text("first line\nsecond line\n", encoding="utf-8")

with open(path, "a", encoding="utf-8") as f:     # append
    f.write("third line\n")

with open(path, encoding="utf-8") as f:
    for number, line in enumerate(f, start=1):   # one line at a time: fine for huge files
        print(number, line.rstrip("\n"))

print(path.name, path.suffix, path.stem, path.exists())
```

`line` includes its `\n`; strip it with `rstrip("\n")` (or `strip()` if spaces don't matter).

## JSON

```python
import json

settings = {"model": "small", "temperature": 0.2, "stop": ["\n\n"], "stream": False}
text = json.dumps(settings, indent=2)          # Python -> JSON text
again = json.loads(text)                       # JSON text -> Python
print(again == settings)                       # True

Path("settings.json").write_text(text, encoding="utf-8")
with open("settings.json", encoding="utf-8") as f:
    loaded = json.load(f)
```

| Python | JSON |
|---|---|
| `dict` | object |
| `list`, `tuple` | array |
| `str` | string |
| `int`, `float` | number |
| `True` / `False` | `true` / `false` |
| `None` | `null` |

Add `ensure_ascii=False` to keep non-English characters readable in the output, and `default=str` to turn
unknown objects (like dates) into strings instead of failing.

## JSONL: one record per line

```python
records = [{"q": "What is 2+2?", "a": "4"}, {"q": "Capital of France?", "a": "Paris"}]

with open("evals.jsonl", "w", encoding="utf-8") as f:
    for r in records:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")

with open("evals.jsonl", encoding="utf-8") as f:
    loaded = [json.loads(line) for line in f if line.strip()]
print(len(loaded), loaded[1]["a"])
```

Why JSONL is everywhere in AI work: you can **append** a record without rewriting the file, **stream** it line
by line, and one broken line doesn't make the whole file unreadable. Fine-tuning data, evaluation sets and
request logs are usually JSONL.

## CSV

```python
import csv

with open("scores.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["question", "score"])
    writer.writeheader()
    writer.writerow({"question": "q1", "score": 0.9})

with open("scores.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["question"], float(row["score"]))   # every CSV value is a string
```

Pass `newline=""` when you open CSV files, or Windows gets blank lines between rows. For bigger tables you'll use
pandas in the data lesson; the `csv` module is enough for small files and needs no install.

## Worked example: append to a log safely

```python
import json
from datetime import datetime, timezone

def log_call(path, prompt, reply, ms):
    record = {
        "at": datetime.now(timezone.utc).isoformat(),
        "prompt": prompt,
        "reply": reply,
        "ms": ms,
    }
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")

log_call("calls.jsonl", "Say hi", "Hi!", 412)
log_call("calls.jsonl", "Say bye", "Bye!", 388)
with open("calls.jsonl", encoding="utf-8") as f:
    times = [json.loads(line)["ms"] for line in f]
print(sum(times) / len(times))
```

Mode `"a"` appends; the date is converted to a string with `isoformat()` because JSON has no date type.
This is a tiny version of the request log you'll keep for every LLM call in the production module.

## Common mistakes

- Leaving out `encoding="utf-8"`.
- `open(path, "w")` when you meant `"a"`, wiping earlier data.
- `f.read()` on a huge file instead of `for line in f`.
- Building paths with `+ "/" +`. Use `Path(...) / "name"`.
- Treating CSV numbers as numbers. They're strings until you convert them.

## Interview questions

**1. What does `with open(...) as f` guarantee?**
That `f.close()` runs when the block ends, normally or because of an exception, so data is flushed and the file handle is released.

**2. `json.dump` vs `json.dumps`?**
`dump` writes to a file object; `dumps` returns a string. Likewise `load` reads a file and `loads` parses a string.

**3. How do you process a file that doesn't fit in memory?**
Iterate over the file object line by line (or in fixed-size chunks), handling each part and keeping only what you need.

**4. Why is JSONL popular for datasets?**
Each line is a complete record, so files can be streamed, appended to, split and processed in parallel, and a corrupt line affects only itself.

**5. What happens when you `json.dumps` a set or a datetime?**
`TypeError: Object of type set is not JSON serializable`. Convert first (`sorted(s)`, `dt.isoformat()`) or pass `default=str`.

## Predict the output

```python
import json

data = {"b": 1, "a": (1, 2), "ok": True, "none": None}
text = json.dumps(data)
print(text)
print(json.loads(text) == data)
print(json.dumps("café"), json.dumps("café", ensure_ascii=False))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{"b": 1, "a": [1, 2], "ok": true, "none": null}
False
"caf\u00e9" "café"
```

Keys keep their order. The tuple became a JSON array, so after `loads` it's a **list**, and `[1, 2] != (1, 2)`,
which makes the comparison `False`. `True` and `None` turn into `true` and `null`. By default non-ASCII
characters are escaped.
