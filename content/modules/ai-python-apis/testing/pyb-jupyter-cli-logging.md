# Logging, command-line tools and notebooks

## 5-minute revision card

**Key rules**

- In each module: `log = logging.getLogger(__name__)`. Configure logging **once**, at the program's entry point (`logging.basicConfig(...)`).
- Levels, low to high: `DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL`. The default shows `WARNING` and above.
- Pass values as arguments: `log.info("loaded %d docs", n)`, not an f-string. Inside `except`, use `log.exception(...)` to include the traceback.
- `argparse` reads command-line arguments and makes `--help` for free. Typer does the same from type hints.
- Results go to stdout, messages to stderr, and the exit code says success (0) or failure (not 0).

**3 gotchas**

- `basicConfig` does nothing if logging is already configured. Pass `force=True` to replace the setup (handy in notebooks).
- `print` for diagnostics in a service: no levels, no timestamps, can't be turned off.
- Logging whole prompts, user data or API keys. Logs live long and travel far.

**3 interview one-liners**

- *print or logging?* `print` for a program's actual output; `logging` for everything about how it ran.
- *Why `getLogger(__name__)`?* Logger names follow the module tree, so you can tune `app.db` separately from `app.api`.
- *What's a notebook good for?* Exploring data and prototyping prompts. Move code that matters into modules with tests.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

Logs are a **flight recorder**: nobody reads them while things go well, and they're the only witness when
something goes wrong at 3 a.m. Levels are the volume knob: in normal times you record warnings and errors; while
investigating, you turn it up to `DEBUG`.

A command-line tool is a **vending machine**: clear buttons (`--help`), a product (stdout), a display for
problems (stderr), and a light that says whether it worked (the exit code). Other programs and scripts can use it
without a human.

A notebook is a **workbench**: great for trying things, messy as a place to keep finished work.

## Coming from JavaScript

| Node | Python |
|---|---|
| `console.log` / `console.error` | `print(...)` / `print(..., file=sys.stderr)` |
| `pino`, `winston` | `logging` (built in) |
| `process.argv`, `commander`, `yargs` | `sys.argv`, `argparse` (built in), Typer, Click |
| `process.exit(1)` | `sys.exit(1)` |
| Observable notebooks, Node REPL | Jupyter, the Python REPL |

## Logging

```python
import logging

log = logging.getLogger(__name__)                     # in every module


def load_docs(paths):
    log.debug("loading %d files", len(paths))
    docs = []
    for p in paths:
        try:
            docs.append(open(p, encoding="utf-8").read())
        except OSError:
            log.exception("could not read %s", p)      # ERROR level plus the traceback
    log.info("loaded %d of %d files", len(docs), len(paths))
    return docs


if __name__ == "__main__":                           # only the entry point configures logging
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    load_docs(["missing.txt"])
```

`log.info("... %d", n)` only builds the message if INFO is switched on, and log tools can group all messages
that share the same template. In module F you'll log one structured line per LLM call (model, tokens, latency,
request id) and build dashboards from it.

## A command-line tool with argparse

```python
# tokcount.py
"""Count words, characters and estimated tokens in text files."""
import argparse
import logging
import sys
from pathlib import Path

log = logging.getLogger("tokcount")


def estimate_tokens(text: str) -> int:
    # Rule of thumb for English: about 4 characters per token. Real counts come from the model's tokenizer.
    return max(1, round(len(text) / 4)) if text else 0


def count(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    return {"file": path.name, "words": len(text.split()), "chars": len(text), "tokens": estimate_tokens(text)}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="+", type=Path, help="text files to count")
    parser.add_argument("--max-tokens", type=int, default=None, help="exit with code 1 if any file is over this")
    parser.add_argument("-v", "--verbose", action="store_true", help="show debug messages")
    args = parser.parse_args(argv)

    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.WARNING,
                        format="%(levelname)s %(name)s: %(message)s", stream=sys.stderr)

    failed = False
    for path in args.files:
        if not path.is_file():
            log.error("not a file: %s", path)
            failed = True
            continue
        row = count(path)
        log.debug("counted %s", path)
        print(f"{row['file']}\t{row['words']} words\t{row['chars']} chars\t~{row['tokens']} tokens")
        if args.max_tokens is not None and row["tokens"] > args.max_tokens:
            log.warning("%s is over the limit (%d > %d)", path.name, row["tokens"], args.max_tokens)
            failed = True
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
```

`main(argv)` takes the arguments as a list, so tests can call `main(["a.txt", "--max-tokens", "5"])` directly.
With `argv=None`, argparse reads the real command line.

## Worked example: test a CLI with capsys and caplog

```python
# test_tokcount.py
import logging

from tokcount import estimate_tokens, main


def test_estimate():
    assert estimate_tokens("") == 0
    assert estimate_tokens("abcd" * 10) == 10


def test_main_prints_counts(tmp_path, capsys):
    f = tmp_path / "a.txt"
    f.write_text("one two three", encoding="utf-8")
    assert main([str(f)]) == 0
    assert capsys.readouterr().out == "a.txt\t3 words\t13 chars\t~3 tokens\n"


def test_limit_warns_and_fails(tmp_path, caplog):
    f = tmp_path / "big.txt"
    f.write_text("x" * 400, encoding="utf-8")
    with caplog.at_level(logging.WARNING):
        assert main([str(f), "--max-tokens", "50"]) == 1
    assert "over the limit" in caplog.text
```

`capsys` captures what was printed; `caplog` captures log records. Testing the exit code matters: CI systems and
shell scripts decide what to do next from it.

## The same tool with Typer (optional)

```python
# tokcount_typer.py: needs typer (about 3 MB with its dependencies)
from pathlib import Path
from typing import Annotated

import typer

from tokcount import count

app = typer.Typer(help="Count words and estimated tokens.")


@app.command()
def main(files: list[Path],
         max_tokens: Annotated[int | None, typer.Option(help="fail if any file is over this")] = None):
    over = False
    for path in files:
        row = count(path)
        typer.echo(f"{row['file']}\t{row['words']} words\t~{row['tokens']} tokens")
        over = over or (max_tokens is not None and row["tokens"] > max_tokens)
    raise typer.Exit(code=1 if over else 0)


if __name__ == "__main__":
    app()
```

Typer builds the options from the type hints: `max_tokens` becomes `--max-tokens`. Use argparse when you want no
extra dependency; Typer when a tool grows several commands.

## Jupyter notebooks

A notebook (`.ipynb`) mixes code cells, their output (tables, charts) and notes. It's good for exploring a dataset,
trying prompts side by side and showing results. Its trap is **hidden state**: cells can run in any order, so a
notebook can work on your screen and fail from top to bottom.

- Before trusting or sharing a notebook: *Restart kernel and run all*.
- When code works, move it into a `.py` module with tests and import it from the notebook.
- Don't put keys in cells; load them from the environment as usual. Notebook outputs are saved in the file, so clear
  outputs that show private data before committing.

To try it: VS Code opens `.ipynb` files with its Jupyter extension, which needs the `ipykernel` package in your
environment; JupyterLab runs in the browser (`pip install jupyterlab`, a large install with many dependencies).
Notebooks aren't used in this course's checks, and nothing in later modules requires them.

## Common mistakes

- Calling `logging.basicConfig` inside library modules instead of once at the entry point.
- Catching an exception and logging only `str(e)`, losing the traceback. Use `log.exception`.
- Printing errors to stdout, so they end up mixed into the data another program reads.
- Always exiting with 0, even after a failure, so CI thinks everything is fine.
- Long notebooks as the only copy of important logic.

## Interview questions

**1. How do you set up logging in a Python application?**
Each module gets `logging.getLogger(__name__)`; the entry point configures handlers, format and level once (basicConfig or dictConfig), usually from settings, so the level can change without code changes.

**2. What's the difference between `log.error` and `log.exception`?**
Both log at ERROR level; `log.exception` (used inside `except`) also records the traceback.

**3. Why separate stdout, stderr and exit codes?**
So the tool composes with others: data goes to stdout for the next program, messages to stderr for humans, and the exit code tells scripts and CI whether it worked.

**4. What shouldn't go in logs for an LLM app?**
API keys, passwords, personal data, and usually full prompts and replies unless redacted and access-controlled. Log ids, sizes, timings, models and token counts instead.

**5. What are the risks of notebooks in a team?**
Hidden state and out-of-order execution, untested code, large diffs and saved outputs that may include private data. Mitigate with restart-and-run-all, moving logic into tested modules, and clearing outputs.

## Predict the output

```python
import logging
import sys

logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s:%(message)s", stream=sys.stdout, force=True)
log = logging.getLogger("app")
log.debug("cache miss")
log.info("loaded %d docs", 3)
log.warning("slow call: %.1fs", 2.345)
db = logging.getLogger("app.db")
db.setLevel(logging.ERROR)
db.warning("retrying")
db.error("database down")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
INFO:app:loaded 3 docs
WARNING:app:slow call: 2.3s
ERROR:app.db:database down
```

DEBUG is below the configured INFO level, so `cache miss` is dropped. `app.db` has its own, stricter level
(ERROR), so its warning is dropped too and only its error appears. `%.1f` rounds 2.345 to one decimal place.
