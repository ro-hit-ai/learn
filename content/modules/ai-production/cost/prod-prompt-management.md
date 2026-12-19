# Prompts as versioned files

## 5-minute revision card

**Key rules**

- A prompt is **code that changes behaviour**. Keep it in Git, review it, test it, and give it a version.
- Never edit a version that has been live. Add `v3.md`. Going back is then one line.
- Model, `max_tokens` and prompt belong together: a prompt that was tuned for one model is a different thing on another.
- Every trace and log line carries the prompt's id. Then you can say which version gave a bad answer.
- Compare versions **case by case**. The average hides that you fixed three and broke two.

**3 gotchas**

- A prompt changed in a web form at 5 pm, without a test, a review or a way back.
- A missing value that turns into "None" or an empty space in the prompt. Make it an error.
- Comparing two versions with one question, typed by hand.

**3 interview one-liners**

- *Why not keep prompts in strings in the code?* It works at first. Files are easier to read, compare and version, and others can review them.
- *How do you release a new prompt?* Run the evals for old and new, look at the broken cases, give it to a small share of users, then to all.
- *How do you roll back?* Set the active version to the old file. No code change.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **cookbook in a restaurant**. The recipe for the soup has a date and a number. If guests complain, you look up which version was cooked yesterday. A cook with a new idea writes a new page and lets people taste both. Nobody scribbles over the old page during
service.

## The files

```text
prompts/support/
  v1.md          the first version, never changed again
  v2.md          one new line: say "I don't know"
  config.toml    which version is live, with which model
```

`prompts/support/v1.md` is the prompt you had in `support.py`, with `$facts` where the facts go:

```text
You answer customers of a bike-hire shop. Use only these facts:
$facts
Keep the reply under 60 words.
```

`prompts/support/v2.md` adds a rule for the questions that the facts don't answer:

```text
You answer customers of a bike-hire shop. Use only these facts:
$facts
If the facts don't answer the question, say you don't know and that a colleague will answer.
Keep the reply under 60 words.
```

```toml
# Which version is live, and the settings that belong to it. A change here is a release.
active = "v1"
model = "claude-haiku-5-5"
max_tokens = 300
```

## The loader

```python
# prompts.py: prompts are files with a version. The code asks for a name and gets the text, the settings and an id.
import hashlib
import os
import tomllib
from dataclasses import dataclass
from pathlib import Path
from string import Template

FOLDER = Path(__file__).parent / "prompts"


@dataclass(frozen=True)
class Prompt:
    name: str
    version: str
    text: str
    model: str
    max_tokens: int

    @property
    def id(self) -> str:
        """Goes into every trace and log line, for example support@v2#1f3a9c2e."""
        return f"{self.name}@{self.version}#{hashlib.sha256(self.text.encode()).hexdigest()[:8]}"


def load_prompt(name: str, version: str | None = None, *, folder: Path = FOLDER, **values: str) -> Prompt:
    """`version` wins, then an environment variable such as PROMPT_SUPPORT=v2, then the config file."""
    config = tomllib.loads((folder / name / "config.toml").read_text(encoding="utf-8"))
    version = version or os.environ.get(f"PROMPT_{name.upper()}") or config["active"]
    file = folder / name / f"{version}.md"
    if not file.is_file():
        known = ", ".join(sorted(p.stem for p in file.parent.glob("*.md")))
        raise FileNotFoundError(f"no version {version!r} of prompt {name!r}. Known: {known}")
    text = Template(file.read_text(encoding="utf-8")).substitute(values).strip()        # a missing value is an error
    return Prompt(name, version, text, config["model"], config["max_tokens"])
```

- **`substitute` raises an error** when a value is missing. `safe_substitute` would leave `$facts` in the text, and the model would answer without any facts.
- **`string.Template` instead of f-strings or `format`**, because prompts often contain `{` and `}` (JSON examples). A real dollar sign is written `$$`.
- **Three ways to choose a version**, strongest first: the argument (for tests), an environment variable (to try it on one server or go back in a minute), and the config file (the normal way, with a review).
- **The id** has a hash of the final text. If somebody changes a fact or edits an old file, the id changes too, and your traces show it.

Facts that change (prices, opening hours) shouldn't live in the prompt file. They come from your data, like `$facts` here.

## Compare two versions

```python
# compare.py: run two versions of a prompt on the same cases, and look at what changed for each case.
import argparse

from evals import load_cases, run_evals, summary
from fake_model import support_brain
from llm import FakeLLM, make_client
from prompts import load_prompt
from support import FACTS


def compare(client, cases, old: str, new: str) -> dict:
    a, b = (run_evals(client, cases, load_prompt("support", v, facts=FACTS).text) for v in (old, new))
    pairs = list(zip(a, b, strict=True))
    return {"old": summary(a)["pass_rate"], "new": summary(b)["pass_rate"],
            "fixed": [x["id"] for x, y in pairs if y["passed"] and not x["passed"]],
            "broken": [x["id"] for x, y in pairs if x["passed"] and not y["passed"]],
            "still_failing": [x["id"] for x, y in pairs if not x["passed"] and not y["passed"]]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("old")
    parser.add_argument("new")
    parser.add_argument("--live", action="store_true", help="use the model from LLM_PROVIDER (costs money)")
    args = parser.parse_args()
    result = compare(make_client() if args.live else FakeLLM(support_brain), load_cases(), args.old, args.new)
    print(f"{args.old}: {result['old']:.0%}   {args.new}: {result['new']:.0%}")
    for key in ("fixed", "broken", "still_failing"):
        print(f"{key}: {', '.join(result[key]) or 'none'}")
```

```text
$ python compare.py v1 v2
v1: 75%   v2: 92%
fixed: dog, student
broken: none
still_failing: deposit
```

v2 fixes the dog and the student discount, and breaks nothing. The deposit question is still in the wrong category. That needs its own fix, and its own version.

**Always read the `broken` line.** A change that fixes five cases and breaks two looks like +3. If one of the two is a safety case, it's a step back.

(The fake model was written so that v2 works. With a real model, run it several times and expect some noise.)

```python
# test_prompts.py: the files load, the settings are clear, and the new version really is better
import pytest

from compare import compare
from evals import load_cases
from fake_model import support_brain
from llm import FakeLLM
from prompts import load_prompt
from support import FACTS, SYSTEM


def test_version_one_is_the_prompt_we_had():
    assert load_prompt("support", "v1", facts=FACTS).text == SYSTEM


def test_argument_beats_environment_beats_config(monkeypatch):
    monkeypatch.delenv("PROMPT_SUPPORT", raising=False)
    assert load_prompt("support", facts=FACTS).version in ("v1", "v2")
    monkeypatch.setenv("PROMPT_SUPPORT", "v2")
    assert load_prompt("support", facts=FACTS).version == "v2"
    assert load_prompt("support", "v1", facts=FACTS).version == "v1"


def test_the_id_changes_with_the_text():
    a, b = load_prompt("support", "v1", facts=FACTS), load_prompt("support", "v1", facts=FACTS + "\nNew fact.")
    assert a.id.startswith("support@v1#") and a.id != b.id


def test_mistakes_are_loud():
    with pytest.raises(FileNotFoundError, match="Known: v1, v2"):
        load_prompt("support", "v9", facts=FACTS)
    with pytest.raises(KeyError):
        load_prompt("support", "v1")


def test_version_two_fixes_two_cases_and_breaks_none():
    result = compare(FakeLLM(support_brain), load_cases(), "v1", "v2")
    assert result["fixed"] == ["dog", "student"] and result["broken"] == [] and result["still_failing"] == ["deposit"]
```

## Make v2 live

One more thing first: `evals.py` still measures the old text in `support.py`. It should measure what your users get. Replace its line `from support import SYSTEM, answer` with these:

```python
from prompts import load_prompt
from support import FACTS, answer

SYSTEM = load_prompt("support", facts=FACTS).text       # the active version
```

Then change `active = "v2"` in `config.toml`, change the expected list in `test_evals.py` to `["deposit"]`, and run `python evals.py --save-baseline`. It now says 92%. Commit
all of it together, so the review shows the new text, the new score and the switch.

## A careful release

1. Offline: the golden set, old against new.
2. **Shadow**: real questions go to both, users see only the old answer. You compare. It costs twice as much for a while.
3. **A small share**: 5% of the users get v2. Each user always gets the same version, or the assistant feels moody. You'll write that in the assignment.
4. Watch errors, tokens and thumbs down **for each version**. Then 50%, then 100%.
5. Keep v1 until you're sure.

A small app can jump from 1 to 5. Skip step 1 never.

## Prompt tools

Products such as Langfuse store prompts on a server, with versions, labels like `production`, and a page where people who don't program can edit them. That's useful when the person who knows the subject writes the prompts. The price: your app depends on another service at
start-up, and a change can reach users without passing your tests. If you use one, keep a copy in the app for when the service is down, and run the evals before a label moves.

Files in Git are enough for most teams to begin with.

## Common mistakes

- `prompt_final_new2.txt`.
- Changing the prompt and the model in the same release. If the score moves, which one was it?
- Version numbers in the files, and no version in the logs.
- A long prompt that nobody dares to shorten. Your evals tell you whether a line still matters: remove it and run them.

## Interview questions

**1. How do you manage prompts in production?**
As versioned files in Git next to a config with model and settings. Changes go through a review and the evals. The id is in every trace, and a rollback changes one line.

**2. How do you compare two prompts?**
On the same golden set with the same model and settings, several runs each. I look at the fixed and the broken cases, by tag, and at tokens and time, then I test it on a share of real traffic.

**3. Why must a user stay on one version during a rollout?**
Their experience should be steady, and I want to measure the effect per user. I hash the user id into 100 groups and give the first 5 the new version.

**4. The provider retires the model you use. What's your plan?**
Treat it like a new prompt version: run the evals with the new model, adapt the prompt in a new file, compare, roll out slowly. The config changes model and prompt together.

**5. Prompts in Git or in a prompt tool?**
Git gives review, tests and history together with the code. A tool lets other people edit and switch quickly. With a tool I'd still require evals before a version goes live, and a local copy.

## Predict the output

```python
from string import Template

text = Template("Use only: $facts. Reply as {\"ok\": true}. Price: $$5")
print(text.substitute(facts="open 9-18"))
try:
    text.substitute()
except KeyError as error:
    print("missing", error)
print(text.safe_substitute()[:16])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
Use only: open 9-18. Reply as {"ok": true}. Price: $5
missing 'facts'
Use only: $facts
```

Braces are ordinary characters for `Template`, and `$$` becomes one dollar sign. `substitute` complains about the missing value. `safe_substitute` stays silent, and the model would get a prompt without facts.
