# P5 milestone 1: design your capstone and build its core

## 5-minute revision card

**Key rules**

- Choose a small problem of a **real** person. "An assistant for everything" can't be finished or measured.
- Write the design before the code: one page, with numbers.
- One door into the app: `ask(question, user) -> Result`. The command, the web and the evals all use it.
- Build one thin line from the question to the answer on the first day. Then make it thicker.
- Write down what you leave out. That list saves your week.

**3 gotchas**

- Starting with the web page. On Thursday it looks good and answers nothing.
- Data you may not use, or that contains other people's private details.
- A golden set "later". Then you only know that it feels better.

**3 interview one-liners**

- *Why this project?* One sentence about a person and their problem, before any technology.
- *What did you cut?* A good answer shows judgement, not weakness.
- *What's a walking skeleton?* The smallest version that goes through every part, from input to deploy.

---

**Track:** AI Engineer · **Guided projects**.

## Mental model

You're **building a bridge in five days**. First you pull one rope across. It carries nothing, but now you know that both sides are connected. Then come the planks. People who begin with a beautiful railing on the left side have no bridge on Friday.

## The five days

| Day | Goal | Done when |
|---|---|---|
| 67 | Design | `check_design.py` says `complete`, and you explained it to somebody |
| 68 | Skeleton | one real question goes through, with the fake model |
| 69 | Core | 10 golden questions, at least 7 pass |
| 70 | Evals and Docker (milestone 2) | a worse version turns the build red |
| 71 | Deploy (milestone 2) | a friend can use it, and the README has numbers |

Day 72 is demo day. If you're late on Day 69, cut features and keep the plan.

## Choose

| Idea | Needs | Comes from |
|---|---|---|
| Ask the rules of your club, school or landlord | RAG, sources | P3 |
| Sort and answer the mails of a small shop | structured output, a person approves | P2 |
| Plan from your notes: find tasks and put them in a list | an agent with 2 or 3 tools | P4 |
| Compare offers as PDF or text: prices, dates, conditions | extraction, checks in code | P1, P2 |

Check your idea with five questions. Is there a person who would use it next week? Can I get the data today, and may I use it? Can I write 10 questions with clear answers? Is a wrong answer annoying, but not dangerous? Does it fit into five days? No medicine, no law, no real money.

**And do you need an LLM at all?** If a search box or a formula solves it, choose another problem.

## Stage 1: the design

Copy this into `DESIGN.md` and replace each TODO:

```text
# Design: (name of your app)

## User and problem
TODO <!-- One kind of user. What do they do today, and what's annoying about it? -->

## What it won't do
TODO <!-- Three things that people will ask for and that you leave out. -->

## Data
TODO <!-- Where does it come from, may you use it, how big is it, who may see what, how does it get updated? -->

## Design
TODO <!-- The path of one question, from the input to the answer. Why RAG, an agent, or neither? -->

## How I know it works
TODO <!-- Your golden cases, the checks, and the numbers you want to reach BEFORE you go live. -->

## Risks
TODO <!-- What's the worst answer it could give? What stops it? What about injected instructions and private data? -->

## Cost
TODO <!-- Tokens for one question * price * questions per day. Plus hosting. -->

## Plan
TODO <!-- Day 68, 69, 70, 71: what works at the end of each day? What do you cut if you're late? -->
```

The comments between `<!--` and `-->` are questions for you. A small program checks that nothing is missing:

```python
# check_design.py: is the design doc complete enough to start? python check_design.py DESIGN.md
import re
import sys
from pathlib import Path

SECTIONS = ["User and problem", "What it won't do", "Data", "Design", "How I know it works", "Risks", "Cost", "Plan"]


def problems(text: str) -> list[str]:
    """Only what a program can see. Whether the idea is good is your job."""
    found = {}
    for part in re.split(r"^## ", text, flags=re.M)[1:]:
        title, _, body = part.partition("\n")
        found[title.strip()] = re.sub(r"<!--.*?-->", "", body, flags=re.S).strip()
    out = [f"{name}: missing" for name in SECTIONS if name not in found]
    out += [f"{name}: too short" for name in SECTIONS if name in found and len(found[name].split()) < 15]
    out += [f"{name}: still has TODO" for name in SECTIONS if "TODO" in found.get(name, "")]
    if "How I know it works" in found and not re.search(r"\d", found["How I know it works"]):
        out.append("How I know it works: name a number you want to reach")
    if "Cost" in found and not re.search(r"\d", found["Cost"]):
        out.append("Cost: make an estimate with numbers")
    return out


if __name__ == "__main__":
    found = problems(Path(sys.argv[1] if len(sys.argv) > 1 else "DESIGN.md").read_text(encoding="utf-8"))
    print("\n".join(found) or "complete")
    sys.exit(1 if found else 0)
```

It can't see if the idea is good. So read your design to somebody who isn't a programmer. Where they ask back, write better.

### A short example

> **How I know it works.** 15 questions from three members of the club. 12 have an answer in the rules, 3 don't. Before going live: 11 of 12 right, 3 of 3 refused, p95 under 6 seconds.
>
> **Cost.** About 1,500 tokens in and 150 out for each question. With $0.10 and $0.50 per million that's $0.000225. 100 questions a day are about 67 cents a month. Hosting: free plan.

Numbers first. Later you can say "I reached 10 of 12, and here's why" instead of "it works quite well".

## Stage 2: the skeleton

```python
# core.py: the one door into your app. The command, the web service and the evals all go through it.
import time
from dataclasses import dataclass, field
from typing import Protocol

from llm import Usage


@dataclass
class Result:
    answer: str
    ok: bool = True                                     # False: refused, no source, out of steps, ...
    sources: list[str] = field(default_factory=list)
    usage: Usage = field(default_factory=Usage)
    model: str = ""
    ms: int = 0


class App(Protocol):
    def ask(self, question: str, user: str) -> Result: ...


class CountingLLM:
    """Goes between your app and the client, and adds up the tokens of one question."""

    def __init__(self, inner):
        self.inner, self.usage, self.model = inner, Usage(), ""

    def complete(self, messages, **kwargs):
        reply = self.inner.complete(messages, **kwargs)
        self.usage.input_tokens += reply.usage.input_tokens
        self.usage.output_tokens += reply.usage.output_tokens
        self.model = reply.model
        return reply


SORRY = "Sorry, that didn't work. Please try again."


def ask(make_app, client, question: str, user: str) -> Result:
    """One question, measured. `make_app` gets a client and returns your App."""
    counter, started = CountingLLM(client), time.perf_counter()
    question = question.strip()
    if not 1 <= len(question) <= 2000:
        return Result("Please ask a question of 1 to 2000 characters.", ok=False)
    try:
        result = make_app(counter).ask(question, user)
    except Exception as error:                          # the user gets a sentence, your log gets the reason
        print(f"ask failed: {type(error).__name__}: {error}")
        result = Result(SORRY, ok=False)
    result.usage, result.model = counter.usage, counter.model
    result.ms = round((time.perf_counter() - started) * 1000)
    return result
```

- **`Result` is what everybody gets**: an answer, whether it's a real one, the sources, the tokens and the time. Measuring is part of it from the first day.
- **`ask` is a fence around your app.** It checks the length, catches crashes, and never shows an error text to a user.
- **`CountingLLM`** sees each call of one question, also the five calls of an agent.

Your app goes here. The example is tiny on purpose:

```python
# myapp.py: YOUR app. This tiny example only shows the shape. Replace what's inside.
from core import Result

FACTS = {"hours": "We're open from 8:00 to 20:00 every day.", "price": "A standard bike costs 4 euros per hour."}

SYSTEM = "Answer only from the facts. If they don't contain the answer, reply exactly: I don't know."


class MyApp:
    def __init__(self, client):
        self.client = client

    def ask(self, question: str, user: str) -> Result:
        facts = "\n".join(f"{name}: {text}" for name, text in FACTS.items())
        reply = self.client.complete([{"role": "user", "content": f"<facts>\n{facts}\n</facts>\n\n{question}"}],
                                     system=SYSTEM, max_tokens=200)
        if reply.stop_reason != "end" or "I don't know" in reply.text:
            return Result("I don't know.", ok=False)
        return Result(reply.text, sources=[name for name, text in FACTS.items() if text in reply.text])


def fake_brain(request: dict) -> str:
    """The free model for tests and demos."""
    question = request["messages"][0]["content"].rsplit("\n", 1)[1].lower()
    if "open" in question:
        return FACTS["hours"]
    return FACTS["price"] if "cost" in question else "I don't know."
```

**To replace it:** in `MyApp.__init__` open your index or your tools. In `ask`, call what you built in P2, P3 or P4, and turn its result into a `Result`. For RAG that's `Result(a.text, ok=a.grounded and a.text != NO_ANSWER, sources=a.cited)`.

```python
# test_contract.py: what must be true for every capstone, whatever it does
import pytest

from check_design import SECTIONS, problems
from core import SORRY, ask
from llm import FakeLLM
from myapp import MyApp, fake_brain

# Change these two for your app.
GOOD_QUESTION = "When are you open?"
IMPOSSIBLE_QUESTION = "Who won the football match?"


def test_a_normal_question_gets_an_answer_with_a_source():
    result = ask(MyApp, FakeLLM(fake_brain), GOOD_QUESTION, "ana")
    assert result.ok and result.answer and result.sources


def test_it_says_so_when_it_does_not_know():
    assert not ask(MyApp, FakeLLM(fake_brain), IMPOSSIBLE_QUESTION, "ana").ok


def test_every_answer_is_measured():
    result = ask(MyApp, FakeLLM(fake_brain), GOOD_QUESTION, "ana")
    assert result.usage.input_tokens > 0 and result.usage.output_tokens > 0 and result.model


@pytest.mark.parametrize("question", ["", "   ", "x" * 2001])
def test_empty_and_huge_questions_cost_nothing(question):
    client = FakeLLM(fake_brain)
    assert not ask(MyApp, client, question, "ana").ok and client.requests == []


def test_a_crash_becomes_a_sentence_without_details(capsys):
    result = ask(MyApp, FakeLLM([RuntimeError("secret-host is down")]), GOOD_QUESTION, "ana")
    assert result.answer == SORRY and not result.ok and "secret" not in result.answer
    assert "secret-host" in capsys.readouterr().out


def test_the_design_checker_sees_gaps():
    full = "".join(f"## {name}\n{'word ' * 15} 80%\n\n" for name in SECTIONS)
    assert problems(full) == []
    assert problems(full.replace("## Risks", "## Other")) == ["Risks: missing"]
    assert "Cost: too short" in problems(full.replace("## Cost\n" + "word " * 15, "## Cost\nword "))
```

These tests stay green while you replace the inside. Only the two questions at the top change. Then add tests for your own parts: the tools, the chunking, the rules.

## Checkpoints

1. `.env` and your private data are ignored by Git, before the first commit.
2. `python check_design.py` prints `complete`.
3. The 8 tests pass with the example, and later with **your** app.
4. 10 golden questions are written down, at least 2 of them must be refused.
5. At least one commit each day, with a message that says why.

## Worked example: cut a design

A first version said: *"A chatbot for bike shops with bookings, payments, a phone line and statistics."* After the five questions:

- **User**: Ben, who answers 30 mails a day.
- **Does**: suggests a reply with the source, and Ben sends it himself.
- **Doesn't**: book, pay, or send anything alone.
- **Works if**: Ben uses 7 of 10 suggestions with at most one small change.

The second version is smaller, and it can fail in a way you can see. That's what makes it a project and not a wish.

## If you get stuck

- **The answers are bad.** Look at the input of the model first. Is the right text in there? If not, it's the search or the tool.
- **Too much to do.** Cut the second data source, the second user role, the nice page. Keep the golden questions.
- **No idea at all.** Take the documents of P3 and a person you know who'd ask about them.

## Common mistakes

- Trying three frameworks on Day 68.
- One golden question, which you also use while you write the prompt.
- Real names and mails of customers in the repository. Invent them.
- Waiting with the first real model call until Day 71.

## Interview questions

**1. Tell me about a project you built.**
Start with the person and the problem. Then one sentence about the solution, one about the hardest decision, and one number. Stop there, and let them ask.

**2. Why RAG and not an agent, or the other way round?**
RAG if the answer is in documents. An agent if the steps depend on what it finds, or if it must do something. I take the simpler one that passes my golden set.

**3. How did you decide what to build first?**
A thin line through all parts, with a fake model. After that I worked on whatever made the most golden questions fail.

**4. What's the worst thing your app could say?**
Name one concrete sentence, and what stops it: a rule in code, a refusal, a person who approves.

**5. What would you do differently?**
Have a real answer ready. "I'd write the golden questions with users on the first day" is better than "nothing".

## Predict the output

```python
per_question = (1500 * 0.10 + 150 * 0.50) / 1_000_000
print(f"${per_question * 100 * 30:.2f} a month")

import re
text = "## Data\n<!-- where from? -->\n"
print(len(re.sub(r"<!--.*?-->", "", text.split("\n", 1)[1]).split()))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
$0.67 a month
0
```

A small model is cheap at this scale. Check the hosting and your own time first. The comment is removed, so the section is empty, and the checker would say "too short".
