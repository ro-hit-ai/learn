# Modules, packages, imports and environment variables

## 5-minute revision card

**Key rules**

- A **module** is one `.py` file. A **package** is a folder of modules with an `__init__.py`.
- `import textkit.cleaning`, `from textkit.cleaning import clean`, `from textkit import clean` (if `__init__.py` re-exports it).
- Code at the top level of a module runs **once**, the first time it's imported. Later imports reuse it.
- `if __name__ == "__main__":` guards code that should run only when the file is run directly.
- Secrets come from the environment: `os.environ.get("API_KEY")`. Never type a key into a `.py` file.

**3 gotchas**

- A file named `random.py`, `json.py` or `email.py` in your folder hides the standard library module of that name.
- Run from the project root. `python textkit/cleaning.py` breaks package imports; `python -m textkit.cleaning` works.
- Two modules importing each other at the top (circular import) give "partially initialized module" errors.

**3 interview one-liners**

- *What does `__init__.py` do?* Marks a folder as a regular package and runs when the package is imported; often it re-exports the public names.
- *What is `__name__`?* The module's name, or `"__main__"` for the file you ran.
- *Where should API keys live?* In environment variables (or a secret manager), loaded at runtime, and out of Git.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

Think of your project as a **filing cabinet**. Each module is a folder of related functions, a package is a
drawer of folders, and `import` is "fetch that folder". Python fetches each folder from the cabinet **once**
and keeps it on the desk (`sys.modules`), so importing it again is instant and doesn't re-run anything.

Where does Python look? First the folder of the script you ran (or the current folder with `python -m`), then
the standard library, then your environment's `site-packages`. That order is why a local `random.py` wins over
the real `random`.

## Coming from JavaScript

| JavaScript (ES modules) | Python |
|---|---|
| `import { clean } from "./cleaning.js"` | `from .cleaning import clean` (inside a package) |
| `import * as cleaning from "./cleaning.js"` | `import textkit.cleaning as cleaning` |
| `export function clean() {}` | Every top-level name is importable; `_name` means "private, please don't" |
| `index.js` re-exports | `__init__.py` re-exports |
| `process.env.API_KEY` | `os.environ.get("API_KEY")` |
| `if (require.main === module)` | `if __name__ == "__main__":` |

## The project you'll build

```text
textkit-project/
  textkit/
    __init__.py
    cleaning.py
  tests/
    test_cleaning.py
  main.py
```

`textkit/cleaning.py`:

```python
import re

_SPACES = re.compile(r"\s+")      # leading underscore: internal detail


def clean(text):
    return _SPACES.sub(" ", text).strip()


def word_count(text):
    return len(clean(text).split()) if text.strip() else 0


if __name__ == "__main__":
    print(clean("  only   runs when you run this file directly  "))
```

`textkit/__init__.py` decides what the package offers at the top level:

```python
from .cleaning import clean, word_count

__all__ = ["clean", "word_count"]
```

`main.py` uses it, and reads a setting from the environment:

```python
import os

from textkit import clean, word_count

mode = os.environ.get("APP_MODE", "dev")
text = "  Large   language models   predict the next token.  "
print(f"[{mode}]", clean(text))
print("words:", word_count(text))
```

`tests/test_cleaning.py`:

```python
from textkit import clean, word_count


def test_clean_collapses_spaces():
    assert clean("  a \n\t b  ") == "a b"


def test_word_count_empty():
    assert word_count("   ") == 0
```

pytest finds files named `test_*.py` and functions named `test_*`, and runs them from the project root, so
`import textkit` works.

## Import styles

```python
import json                          # use as json.loads(...)
import numpy as np                   # common short aliases: np, pd
from pathlib import Path             # one name
from textkit import clean, word_count
```

Avoid `from module import *`: nobody can tell where a name came from. Put imports at the top of the file,
in three groups: standard library, third-party packages, your own code.

## `__name__` and `python -m`

When you run `python main.py`, that file's `__name__` is `"__main__"`. Every imported module gets its real
name (`"textkit.cleaning"`). So the block under `if __name__ == "__main__":` is a safe place for a quick demo:
it runs when you run the file, and stays silent when someone imports it.

`python -m textkit.cleaning` runs a module **as part of its package**, from the current folder. Use it for
modules inside packages and for tools: `python -m pip`, `python -m venv`, `python -m pytest`.

## Environment variables and secrets

```python
import os

api_key = os.environ.get("LLM_API_KEY")
if not api_key:
    raise SystemExit("Set LLM_API_KEY first. See the README for how.")
```

- Set it in your terminal for this session only (the Local Lab shows the command for your shell). It isn't
  saved in any file.
- Many projects use a `.env` file with `KEY=value` lines plus a loader package. If you do, put `.env` in
  `.gitignore` **before** you create it, and commit a `.env.example` with empty values instead.
- Never print a key, log it, or paste it into a lesson, an issue or a chat.

In this course every LLM lab works **without** a key first (with a fake client). A key is always optional.

## The standard library: your free toolbox

| Module | Use it for |
|---|---|
| `pathlib` | File paths that work on every OS |
| `json`, `csv` | Reading and writing data files |
| `re` | Regular expressions |
| `datetime` | Dates and times (use time zones!) |
| `collections`, `itertools`, `functools` | Counting, grouping, batching, caching |
| `logging` | Real logs instead of `print` |
| `os`, `sys` | Environment variables, arguments, the interpreter |
| `unittest.mock` | Fakes for tests (you'll fake LLM clients with it) |

Check the standard library before you install a package.

## Worked example: find a shadowing bug

You create `random.py` with `import random; print(random.choice([1, 2]))` and run it. It fails with
`AttributeError: module 'random' has no attribute 'choice'`. Why? `import random` found **your** file first,
because the script's own folder comes first on the search path. Your file has no `choice`.

Fix: rename the file (`pick_random.py`) and delete any `__pycache__` folder next to it. To see where a module
really comes from, print `random.__file__`.

## Common mistakes

- Naming files after standard modules: `json.py`, `random.py`, `test.py`, `email.py`, `logging.py`.
- Running a file deep inside a package directly, then "fixing" imports with `sys.path` hacks.
- Putting slow work (loading a model, calling an API) at module top level, so even importing is slow.
- Hard-coding API keys "just for now". They end up in Git history, which is very hard to clean.
- Circular imports. Move the shared code into a third module both can import.

## Interview questions

**1. What's the difference between a module and a package?**
A module is a single `.py` file. A package is a directory of modules, usually with `__init__.py`, imported with dotted names like `textkit.cleaning`.

**2. What does `if __name__ == "__main__":` do?**
It runs the block only when the file is executed directly, not when it's imported, because `__name__` is `"__main__"` only for the entry script.

**3. Why use `python -m`?**
It runs a module by its import name with the current folder on the path, so package-relative imports work, and `python -m pip` guarantees you use the pip of that interpreter.

**4. How does Python decide which module to import?**
It checks `sys.modules` first (already imported), then searches `sys.path` in order: the script's folder, the standard library, then site-packages. The first match wins.

**5. How do you handle API keys in a Python app?**
Read them from environment variables or a secret manager at runtime, keep `.env` out of Git, commit only an example file, and never log them.

## Predict the output

```python
import math
import math as m
from math import sqrt
import sys

print(m is math, sqrt is math.sqrt)
print(__name__)
print("math" in sys.modules)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True True
__main__
True
```

All three imports give you the **same** module object; Python loaded it once and cached it in `sys.modules`.
The file you run is always called `__main__`.
