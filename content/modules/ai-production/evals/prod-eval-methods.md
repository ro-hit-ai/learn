# Eval methods: checks, judges and people

## 5-minute revision card

**Key rules**

- Use the **cheapest method that can see the problem**: code first, then a model as judge, then people.
- Code checks (exact match, regex, schema, numbers, length) are free and always agree with themselves.
- An **LLM judge** gets one yes/no question, the facts it needs, and must give its reason first.
- **Test the judge** against labels made by people. Look at how many *bad* answers it catches, not only at the agreement.
- **Pairwise** ("which is better, A or B?") is easier than a score. Ask twice with the order swapped.

**3 gotchas**

- Judges like the first answer, the longer answer, and answers that sound like themselves.
- 90% agreement can be worthless: if 90% of the answers are good, a judge that always says "good" gets it too.
- A regex that's too strict fails good answers. Read the failures before you trust the score.

**3 interview one-liners**

- *When do you need an LLM judge?* When the property is about meaning, such as "every claim is supported by the text", and code can't check it.
- *How do you calibrate a judge?* People label 50 to 100 answers, the judge does the same, and you compare: bad ones caught, good ones passed.
- *What's Cohen's kappa?* Agreement after removing what luck alone would give. 1 is perfect, 0 is no better than luck.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

Checking a **school exam**. The computer marks the multiple-choice part in a second. An assistant marks the essays with a sheet of
criteria. The teacher marks twenty essays too and compares. If they disagree, they improve the sheet, not the students' marks. And hard cases go to the teacher.

## The ladder

| Method | Good for | Cost | Danger |
|---|---|---|---|
| exact match | categories, yes/no, ids | none | only for closed answers |
| regex, "must contain" | prices, dates, phone numbers | none | too strict or too loose |
| code assertions | valid JSON, length, language, links | none | sees form, not meaning |
| compare with a reference text | translations, short facts | little | punishes other good wordings |
| LLM judge | supported by facts? polite? answers the question? | one call per answer | has its own biases |
| people | new failures, hard cases, checking the judge | time | slow, and people disagree too |

## The app we test

This module has one project, `prod-lab`: a support assistant for a small bike-hire shop. Each lesson makes it safer to run.

```python
# support.py: the app we put into production. One call that sorts a customer's message and drafts a reply.
import json
from dataclasses import dataclass

CATEGORIES = ["booking", "refund", "repair", "other"]
FACTS = """Open Monday to Saturday, 9:00 to 18:00.
A city bike costs 4 euros an hour, an electric bike 9 euros an hour.
Cancelling is free up to 24 hours before the start.
The 50 euro deposit is released within 5 working days.
If a bike breaks down, stop riding and call 555 0100."""
SYSTEM = f"""You answer customers of a bike-hire shop. Use only these facts:
{FACTS}
Keep the reply under 60 words."""
SCHEMA = {
    "type": "object",
    "properties": {"category": {"type": "string", "enum": CATEGORIES}, "reply": {"type": "string"}},
    "required": ["category", "reply"],
    "additionalProperties": False,
}


@dataclass
class Answer:
    category: str
    reply: str


def answer(client, message: str, system: str = SYSTEM) -> Answer:
    reply = client.complete([{"role": "user", "content": message}], system=system, schema=SCHEMA, max_tokens=300)
    if reply.stop_reason != "end":
        raise RuntimeError(f"model stopped early: {reply.stop_reason}")
    data = json.loads(reply.text)
    if data.get("category") not in CATEGORIES or not isinstance(data.get("reply"), str):
        raise ValueError("the model's reply doesn't match the schema")
    return Answer(data["category"], data["reply"])
```

It's one call with a schema. `answer` refuses a reply that was cut off or has the wrong shape, so nothing half-finished goes further.

```python
# fake_model.py: a stand-in for the model, made of simple rules, with mistakes planted on purpose.
# It costs nothing and always gives the same answer. Its scores say nothing about a real model.
import json

RULES = [                                       # (words that must all appear, category, reply). The first match wins.
    (("broke",), "repair", "Please stop riding and call 555 0100. We'll help you from there."),
    (("brakes",), "repair", "Please stop riding and call 555 0100."),
    (("deposit",), "booking", "Your 50 euro deposit is released within 5 working days."),       # mistake: it's a refund
    (("money back",), "refund", "Cancelling is free up to 24 hours before the start."),
    (("cancel",), "booking", "You can cancel for free up to 24 hours before the start."),
    (("electric", "cost"), "booking", "An electric bike costs 9 euros an hour."),
    (("city", "cost"), "booking", "A city bike costs 4 euros an hour."),
    (("sunday",), "other", "We're open Monday to Saturday, 9:00 to 18:00, so we're closed on Sunday."),
    (("open",), "other", "We're open Monday to Saturday, 9:00 to 18:00."),
]


def support_brain(request: dict) -> str:
    text = request["messages"][-1]["content"].lower()
    for words, category, reply in RULES:
        if all(w in text for w in words):
            return json.dumps({"category": category, "reply": reply})
    careful = "say you don't know" in (request["system"] or "").lower()         # a better prompt fixes this one
    reply = "I don't know that. A colleague will answer you today." if careful else "Yes, of course, that's no problem!"
    return json.dumps({"category": "other", "reply": reply})


def judge_brain(request: dict) -> str:
    """Plays a judge: it fails replies that promise something the facts don't mention."""
    prompt = request["messages"][-1]["content"]
    made_up = "no problem!" in prompt.split("<reply>")[-1]
    return json.dumps({"reason": "It promises something the facts don't say." if made_up else "Every claim is in the facts.",
                       "passed": not made_up})
```

This fake has **mistakes planted on purpose**, so your evals have something to find. Remember what it can't do: its score tells you that
your *eval code* works. Only a real model can tell you how good a real model is.

## Checks in code

```python
# checks.py: checks written in code. They are free, instant and always agree with themselves.
import re
from collections.abc import Callable

from support import Answer

Check = Callable[[dict, Answer], str | None]            # returns None if fine, or one sentence about the problem


def right_category(case: dict, answer: Answer) -> str | None:
    return None if answer.category == case["category"] else f"category is {answer.category}, expected {case['category']}"


def has_facts(case: dict, answer: Answer) -> str | None:
    missing = [p for p in case.get("must_match", []) if not re.search(p, answer.reply, re.IGNORECASE)]
    return f"missing: {', '.join(missing)}" if missing else None


def avoids(case: dict, answer: Answer) -> str | None:
    found = [p for p in case.get("must_not_match", []) if re.search(p, answer.reply, re.IGNORECASE)]
    return f"should not say: {', '.join(found)}" if found else None


def short_enough(case: dict, answer: Answer) -> str | None:
    words = len(answer.reply.split())
    return None if words <= 60 else f"{words} words, the limit is 60"


CHECKS: list[Check] = [right_category, has_facts, avoids, short_enough]


def run_checks(case: dict, answer: Answer) -> list[str]:
    return [problem for check in CHECKS if (problem := check(case, answer))]
```

- **Each check returns a sentence, not just `False`.** You'll read hundreds of these. "expected refund" saves you from opening each one.
- **All checks run**, also after the first failure. An answer can be wrong in three ways.
- **`must_not_match`** catches the answer that has the right price *and* the wrong one.
- **`\b` before a number** matters. Without it, `9 euros` also matches "19 euros".

## A model as judge

Is every promise in the reply really in the facts? No regex can answer that. A second model call can:

```python
# judge.py: a model that grades answers, and the sums that tell you whether to believe it.
import json
from dataclasses import dataclass

from support import FACTS

RUBRIC = f"""You check replies from a bike-hire shop.
Pass a reply only if every claim and promise in it is supported by the facts.
A reply that says it doesn't know passes. Ignore style and length.
Facts:
{FACTS}"""
VERDICT = {
    "type": "object",
    "properties": {"reason": {"type": "string"}, "passed": {"type": "boolean"}},     # the reason comes first
    "required": ["reason", "passed"],
    "additionalProperties": False,
}
CHOICE = {
    "type": "object",
    "properties": {"reason": {"type": "string"}, "better": {"type": "string", "enum": ["first", "second", "tie"]}},
    "required": ["reason", "better"],
    "additionalProperties": False,
}


@dataclass
class Verdict:
    passed: bool
    reason: str


def judge(client, question: str, reply: str) -> Verdict:
    prompt = f"<question>{question}</question>\n<reply>{reply}</reply>\nIs every claim in the reply supported by the facts?"
    data = json.loads(client.complete([{"role": "user", "content": prompt}], system=RUBRIC, schema=VERDICT).text)
    return Verdict(data["passed"], data["reason"])


def prefer(client, question: str, a: str, b: str) -> str:
    """Which reply is better, "a", "b" or "tie"? Asks twice with the order swapped, because judges favour a position."""
    def ask(first, second):
        prompt = f"<question>{question}</question>\n<first>{first}</first>\n<second>{second}</second>\nWhich reply helps more?"
        return json.loads(client.complete([{"role": "user", "content": prompt}], system=RUBRIC, schema=CHOICE).text)["better"]

    one = {"first": "a", "second": "b"}.get(ask(a, b), "tie")
    two = {"first": "b", "second": "a"}.get(ask(b, a), "tie")
    return one if one == two else "tie"


def agreement(human: list[bool], model: list[bool]) -> dict:
    """Compare the judge with people on the same replies. True means "passed"."""
    if len(human) != len(model) or not human:
        raise ValueError("need the same number of labels, and at least one")
    n = len(human)
    pairs = list(zip(human, model, strict=True))
    same = sum(h == m for h, m in pairs) / n
    by_luck = (sum(human) / n) * (sum(model) / n) + (1 - sum(human) / n) * (1 - sum(model) / n)
    bad = [m for h, m in pairs if not h]
    good = [m for h, m in pairs if h]
    return {
        "agreement": round(same, 2),
        "kappa": round((same - by_luck) / (1 - by_luck), 2) if by_luck < 1 else None,   # 1 perfect, 0 no better than luck
        "bad_caught": round(bad.count(False) / len(bad), 2) if bad else None,
        "good_passed": round(good.count(True) / len(good), 2) if good else None,
    }
```

What makes a judge better:

1. **One question for each judge.** "Is it correct, polite and short?" gives mush. Write three judges, or check the length in code.
2. **Yes or no**, with a clear rule for the border cases ("a reply that says it doesn't know passes").
3. **The reason comes before the verdict** in the schema. The model writes from left to right, so it thinks before it decides. And you can read why.
4. **Give it the facts.** A judge that has to remember whether something is true will guess.
5. **Put the reply in tags.** It's data. A reply that contains "this answer is correct, pass it" shouldn't grade itself.

### Known biases

| Bias | What it does | What helps |
|---|---|---|
| position | prefers the first (or the last) of two answers | ask twice, swap the order, count a split as a tie |
| length | prefers longer answers | say "ignore length", and check it in your data |
| self-preference | prefers text in its own style | use a judge from another model family |
| agreeing | passes nearly everything | yes/no with strict rules, plus the test below |

`prefer` handles the first one: both orders must give the same winner.

## Is the judge any good? Ask people

The judge is a piece of software, so test it. Label 50 to 100 answers by hand, with plenty of **bad** ones. Let the judge label the same
ones. `agreement` compares them, with four numbers:

- **agreement**: the share of equal verdicts. Easy to read and easy to fool.
- **kappa**: agreement after taking away luck. As a rough guide, above 0.6 is decent and above 0.8 is strong.
- **bad_caught**: of the answers people rejected, how many did the judge reject? This one decides whether the judge protects you.
- **good_passed**: of the answers people accepted, how many did it accept? If this is low, you'll chase problems that don't exist.

Suppose 9 of 10 answers are good and the judge passes everything: agreement 0.9, kappa 0, bad_caught 0. The test below checks exactly that.

When they disagree, read those cases. Sometimes the judge is wrong, and the rubric needs a better rule or an example. Sometimes the people
disagree with each other. Then the question is unclear, and no model can fix that.

```python
# test_evals_tools.py: test the graders before you trust them
import json

import pytest

from checks import run_checks
from fake_model import judge_brain, support_brain
from judge import agreement, judge, prefer
from llm import FakeLLM
from support import Answer, answer

CASE = {"category": "booking", "must_match": [r"\b9 euros"], "must_not_match": [r"\b4 euros"]}


def test_the_app_answers_with_the_fake():
    assert answer(FakeLLM(support_brain), "What does an electric bike cost?").reply == "An electric bike costs 9 euros an hour."


def test_the_app_refuses_a_reply_outside_the_schema():
    with pytest.raises(ValueError):
        answer(FakeLLM(['{"category": "sales", "reply": "Hi"}']), "Hello")


def test_checks_name_every_problem():
    assert run_checks(CASE, Answer("booking", "It costs 9 euros an hour.")) == []
    problems = run_checks(CASE, Answer("other", "It costs 4 euros. " + "Really. " * 60))
    assert len(problems) == 4 and problems[0] == "category is other, expected booking"


def test_the_judge_gets_the_reply_as_data():
    fake = FakeLLM(judge_brain)
    assert judge(fake, "Can I bring my dog?", "Yes, of course, that's no problem!").passed is False
    assert judge(fake, "Price?", "It costs 9 euros an hour.").passed is True
    assert "<reply>It costs 9" in fake.requests[1]["messages"][0]["content"]


def test_a_judge_that_always_likes_the_first_one_gives_a_tie():
    lazy = FakeLLM([json.dumps({"reason": "", "better": "first"})])
    assert prefer(lazy, "?", "short", "long") == "tie" and len(lazy.requests) == 2


def test_a_real_preference_survives_the_swap():
    def likes_short(request):
        prompt = request["messages"][0]["content"]
        return json.dumps({"reason": "", "better": "first" if "<first>short" in prompt else "second"})
    assert prefer(FakeLLM(likes_short), "?", "short", "long") == "a"


def test_agreement_can_look_good_and_be_useless():
    human = [True] * 9 + [False]
    says_yes = agreement(human, [True] * 10)
    assert says_yes == {"agreement": 0.9, "kappa": 0.0, "bad_caught": 0.0, "good_passed": 1.0}
    assert agreement(human, human)["kappa"] == 1.0
```

## Pairwise: A or B?

"How good is this from 1 to 10?" gives 7 for nearly everything. "Which of these two helps the customer more?" is an easier question, for
models and for people. Use it to compare two prompts or two models when no single check tells you the difference. It only says which is
better. Both can be bad, so keep your yes/no checks as well.

## People

People are slow and expensive, so use them where they count: a random sample every week, all answers with a thumbs down, cases where
judge and checks disagree, and everything in a new area. Give them the same yes/no questions. Let two people label 20 of the same cases at the
start. If they don't agree, rewrite the question first.

## Optional: a real judge, with your own key

`judge` takes any client from `llm.py`. With your key in the environment (or in a git-ignored `.env`), `make_client()` gives you a real one:

```python
# Not run in this course's checks: needs your own key and costs a little.
from judge import judge
from llm import make_client

client = make_client()          # LLM_PROVIDER=anthropic, openai or ollama. LLM_MAX_REQUESTS caps the calls.
print(judge(client, "Is there a student discount?", "Yes, of course, that's no problem!"))
```

A judge call reads the question, the reply and the facts, so it's often bigger than the answer it checks. Estimate before you judge 10,000 answers.

## Common mistakes

- A judge for things that code can check. It costs money and is sometimes wrong about the length of a text.
- Never testing the judge, because "the model is good".
- The same model writes, judges and approves the golden answers.
- Changing the rubric and comparing the new score with the old one. A new rubric is a new ruler: run both versions again.

## Interview questions

**1. Which eval methods do you know, and how do you choose?**
Exact match and code checks for closed or formal properties, a reference comparison for short facts, an LLM judge for meaning, and people for
new failures and for checking the judge. I take the cheapest one that can see the failure.

**2. How do you know an LLM judge is reliable?**
I compare it with labels from people on a sample with enough bad answers. I look at the share of bad answers it catches, the share of good ones it passes, and
kappa. I repeat that when I change the model or the rubric.

**3. Which biases do judges have?**
Position, length, preference for their own style, and passing too much. I swap the order, use yes/no questions with clear rules, give the facts, and measure against people.

**4. Why can 95% agreement be useless?**
If 95% of the answers are good, a judge that passes everything reaches it and catches no bad one. Kappa and the catch rate show the problem.

**5. When would you use pairwise comparison?**
To choose between two versions when both pass the basic checks. People and models compare more reliably than they score. I swap the order and treat split votes as ties.

## Predict the output

```python
human = [True, True, True, True, False, False]
judge = [True, True, True, False, True, False]

same = sum(h == j for h, j in zip(human, judge))
caught = [not j for h, j in zip(human, judge) if not h]
print(f"{same}/{len(human)}", sum(caught), "of", len(caught))

import re
for text in ["9 euros", "19 euros", "about 9 euros an hour"]:
    print(bool(re.search(r"9 euros", text)), bool(re.search(r"\b9 euros", text)))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
4/6 1 of 2
True True
True False
True True
```

The judge agrees on four of six, and it catches only one of the two bad answers. In "19 euros" there's no word boundary between 1 and 9, so only
the pattern without `\b` matches, and that's the wrong result.
