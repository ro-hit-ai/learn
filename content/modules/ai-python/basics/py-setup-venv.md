# Python setup: the REPL, scripts, venv, pip and uv

## 5-minute revision card

**Key rules**

- One project, one virtual environment (`.venv`). Never install project packages globally.
- Activate the venv before `pip install`, or use `uv`, which finds `.venv` by itself.
- Record what you installed: `requirements.txt` (pip) or `pyproject.toml` + `uv.lock` (uv).
- Add `.venv/` to `.gitignore`. Commit the list of packages, not the packages.
- `python -m pip` is safer than plain `pip`: it uses the pip that belongs to that `python`.

**3 gotchas**

- On Windows, `python3` in Git Bash can be a Microsoft Store placeholder. Use `python` or `py`.
- PowerShell may block `Activate.ps1`. Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.
- A new terminal window is not activated. Check with `python -c "import sys; print(sys.prefix)"`.

**3 interview one-liners**

- *What is a virtual environment?* A folder with its own Python and its own installed packages, so projects don't clash.
- *pip vs uv?* Same job; uv is a much faster tool that also manages Python versions and lock files.
- *Why `python -m pip`?* It runs the pip module of that exact interpreter, so the package lands where you expect.

---

**Track:** AI Engineer · **Python foundations**.

## Mental model

Think of your computer's Python as a **shared kitchen**. If every project puts its ingredients on the same
shelf, one recipe needs flour version 1 and the next needs version 2, and someone's dinner breaks.
A **virtual environment is a private cupboard** for one project: its own copy of the Python program and a
shelf only that project uses. Activating it means "cook from this cupboard now".

In Node you already know this: `node_modules` is per project. Python doesn't do that by default, so you
create the cupboard yourself with `venv` (built in) or `uv`.

## Coming from JavaScript

| Node | Python |
|---|---|
| `node` (REPL) / `node app.js` | `python` (REPL) / `python app.py` |
| `npm install x` | `python -m pip install x` or `uv add x` |
| `package.json` | `requirements.txt` or `pyproject.toml` |
| `package-lock.json` | `uv.lock` (or a pinned `requirements.txt`) |
| `node_modules/` (automatic) | `.venv/` (you create it) |
| `npx tool` | `uv run tool` or `python -m tool` |

## The REPL and scripts

Type `python` (Windows: `py` also works) to get the `>>>` prompt. It evaluates each line and prints the
result, which is great for checking a small idea. `exit()` leaves.

A script is a `.py` file you run with `python hello.py`. Inside a script, nothing is printed unless you call `print`.

## Virtual environments with venv + pip

```bash
python -m venv .venv            # create the cupboard (once)
source .venv/bin/activate       # macOS/Linux; Git Bash on Windows: source .venv/Scripts/activate
python -m pip install httpx     # installs into .venv only
python -m pip freeze > requirements.txt
deactivate
```

PowerShell activates with `.venv\Scripts\Activate.ps1`, CMD with `.venv\Scripts\activate.bat`. The Local Lab
below shows the right command for your shell.

## The same with uv

```bash
uv init          # creates pyproject.toml
uv add httpx     # creates .venv if needed, installs, and records it in pyproject.toml + uv.lock
uv run main.py   # runs inside the project's environment, no activation needed
```

uv is optional in this course. Every lab shows both; pick one with the **pip / uv** switch and stay with it.

## Worked example: a fresh project

1. `mkdir hello-py && cd hello-py`
2. Create the environment (pip: `python -m venv .venv` then activate it; uv: `uv init`).
3. Install one package: `httpx`.
4. Write `main.py`:

   ```python
   import sys
   import httpx

   print("Python", sys.version.split()[0])
   print("httpx", httpx.__version__)
   print("running from", sys.prefix)
   ```

5. Run it. `sys.prefix` should end in `.venv`. If it doesn't, the environment isn't active.

## Why it works this way

**Activating changes one thing: `PATH`.** Your shell looks for `python` in a list of folders, from first to last. The
activate script puts the environment's folder at the front, so `python` now means that copy. Nothing else is "switched on",
which explains three things that surprise people:

- A new terminal isn't activated, because it starts with its own `PATH`.
- You can skip activation and call the environment's `python` by its full path. That's what editors, cron jobs and Docker files do.
- `sudo python` or a script started by another program may use a different Python, even though your prompt says `(.venv)`.

**How does that copy know where its packages are?** Next to it is a small file, `.venv/pyvenv.cfg`. When Python starts and finds
it, it sets `sys.prefix` to the `.venv` folder and looks for packages there. `sys.base_prefix` still points at the Python it was made from.

**Why can't you move or copy a `.venv`?** The scripts inside, such as `pip`, contain the full path of the folder they were made in.
Delete it and create it again from your package list. If that feels risky, your package list isn't complete, and it's better to
find out today than on the server.

## Harder exercise: prove which Python you're using

"It works in my terminal but not in the editor" is nearly always this problem. Write `check_env.py`, which prints:

1. the full path of the running Python (`sys.executable`)
2. `venv: yes` or `venv: no` (compare `sys.prefix` with `sys.base_prefix`)
3. where `httpx` would be imported from, or `httpx: not found`, **without a crash** (look at `importlib.util.find_spec`)

Run it three ways: with the environment active, after `deactivate`, and after `deactivate` but with the full path of the
environment's Python. **Write down your three predictions first.** Which two runs agree, and why?

## Common mistakes

- On Ubuntu and Debian, `python3 -m venv` can stop with "ensurepip is not available". Install the missing system package once
  (`sudo apt install python3-venv`), delete the half-made `.venv`, and create it again. The command is `python3` there until an environment is active.
- Running `pip install` with no venv active, so the package goes into the global Python.
- Committing `.venv/` to Git (thousands of files, and they only work on your machine).
- Having two Pythons and installing with one and running with the other. `python -m pip` avoids this.
- Naming your file `random.py` or `json.py`, which hides the standard library module with the same name.
- Putting an API key in `main.py`. Keys go in environment variables (you'll do this in module B).

## Interview questions

**1. Why use a virtual environment?**
Each project gets its own package versions, so upgrading one project can't break another, and the setup is reproducible.

**2. What does activating a venv actually do?**
It puts `.venv`'s `bin` (or `Scripts`) folder first on `PATH`, so `python` and `pip` mean the venv's copies.

**3. requirements.txt vs a lock file?**
A requirements file lists packages (pinned if you froze them). A lock file records the exact versions of
everything, including dependencies of dependencies, so installs are identical everywhere.

**4. What does `python -m something` do?**
Runs a module as a program using that interpreter, for example `python -m pip`, `python -m venv`, `python -m pytest`.

**5. Where do installed packages go?**
Into the environment's `site-packages` folder. `python -m pip show httpx` prints the location.

## Predict the output

You run this in a terminal where **no** virtual environment is active, from a folder that contains `.venv`:

```python
import sys
print(sys.prefix.endswith(".venv"))
print(sys.prefix == sys.base_prefix)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
False
True
```

Having a `.venv` folder nearby changes nothing until you activate it (or use `uv run`). Outside a venv,
`sys.prefix` and `sys.base_prefix` are the same; inside one they differ.
