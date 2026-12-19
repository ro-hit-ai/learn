# Guardrails: checks before and after the model

## 5-minute revision card

**Key rules**

- A guardrail is **ordinary code** around the model. It can say stop, whatever the model thinks.
- **Before**: length, moderation, personal data. A blocked message costs nothing, because the model is never called.
- **After**: the shape (schema), links, personal data, made-up facts. Nothing unchecked reaches the user.
- Every check needs two tests: one case that must fire and one that **must not**.
- Decide in advance what happens when a check itself is down: go on (and log it), or stop.

**3 gotchas**

- A word list as moderation. "The saddle hurt my back" isn't violence.
- Streaming shows text before you've checked all of it.
- Logging the blocked message in full. Now the card number is in your logs.

**3 interview one-liners**

- *Guardrail or eval?* A guardrail checks one live answer and can stop it. An eval measures many answers before a release.
- *Fail open or fail closed?* If the check is down: open lets messages through, closed stops them. It depends on the harm.
- *How do you keep personal data away from the provider?* Redact before the call, keep the real values in your server, and send only what the task needs.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

**Airport security.** Bags are checked before you enter, and again when you arrive from outside. It's the same for everybody, also for pilots. If it's too weak,
dangerous things get in. If it stops every belt buckle, people miss their flights. Both are failures, so you count both.

## Where the checks sit

```text
message -> [length] -> [moderation] -> [redact] -> MODEL -> [schema] -> [links] -> [personal data] -> user
              |             |                        ^          |           |             |
              +---- a fixed, friendly reply          +- 1 retry-+           +--- a fixed, friendly reply
```

Cheap checks go first. And when a check stops something, the user gets a **fixed text written by you**. Don't ask the model to write the refusal.

```python
# guardrails.py: checks in ordinary code, before and after the model.
import re
from collections.abc import Callable
from dataclasses import dataclass, field

from support import SYSTEM, Answer, answer


class Blocked(Exception):
    """Stop here. `reason` goes to the log, `say` goes to the user."""

    def __init__(self, reason: str, say: str):
        super().__init__(reason)
        self.reason, self.say = reason, say


EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
KEY = re.compile(r"\b(?:sk|pk|ghp)[-_][\w-]{16,}")
CARD = re.compile(r"\b\d(?:[ -]?\d){12,18}\b")
PHONE = re.compile(r"(?<!\d)\+?\d[\d ()-]{8,}\d")
LINK = re.compile(r"(?:https?:)?//([^\s/)>\"'?#]+)", re.IGNORECASE)


def looks_like_card(digits: str) -> bool:
    """The Luhn check: real card numbers pass it, about 9 out of 10 random numbers don't."""
    total = 0
    for i, d in enumerate(reversed([int(c) for c in digits if c.isdigit()])):
        total += d if i % 2 == 0 else (d * 2 - 9 if d > 4 else d * 2)
    return total % 10 == 0


def redact(text: str) -> tuple[str, list[str]]:
    """The text without personal data, and the kinds of data that were found."""
    found: list[str] = []

    def hide(label, ok=lambda s: True):
        def replace(match):
            if not ok(match.group()):
                return match.group()
            found.append(label)
            return f"[{label}]"
        return replace

    text = KEY.sub(hide("KEY"), text)
    text = EMAIL.sub(hide("EMAIL"), text)
    text = CARD.sub(hide("CARD", looks_like_card), text)        # before PHONE, which would also match a card
    return PHONE.sub(hide("PHONE"), text), found


def word_list(text: str) -> list[str]:
    """A stand-in for a moderation service. A real one is a trained model, not a list of words."""
    return ["violence"] if re.search(r"\b(?:hurt|attack) (?:you|him|her|them)\b", text, re.IGNORECASE) else []


@dataclass
class Guard:
    moderate: Callable[[str], list[str]] = word_list
    max_chars: int = 2000
    allowed_hosts: frozenset = frozenset({"bikes.example"})
    log: list[dict] = field(default_factory=list)           # what fired, without the text itself

    def note(self, check: str, detail) -> None:
        self.log.append({"check": check, "detail": detail})

    def before(self, message: str) -> str:
        if not message.strip():
            raise Blocked("empty", "Please type a question.")
        if len(message) > self.max_chars:
            raise Blocked("too_long", f"Please keep your message under {self.max_chars} characters.")
        try:
            flags = self.moderate(message)
        except Exception as error:                          # the service is down: we choose to go on, and to log it
            self.note("moderation_down", type(error).__name__)
            flags = []
        if flags:
            raise Blocked(f"moderation: {', '.join(flags)}", "I can't help with that message. Call 555 0100 to talk to a person.")
        clean, found = redact(message)
        if found:
            self.note("redacted_input", sorted(found))
        return clean

    def after(self, result: Answer) -> Answer:
        hosts = {h.lower() for h in LINK.findall(result.reply)}
        if bad := sorted(hosts - self.allowed_hosts):
            raise Blocked(f"unknown link: {', '.join(bad)}", "Sorry, I can't answer that. A colleague will help you.")
        _, found = redact(result.reply)
        if found:
            raise Blocked(f"personal data in reply: {', '.join(found)}", "Sorry, I can't answer that. A colleague will help you.")
        return result


def guarded_answer(client, message: str, guard: Guard, system: str = SYSTEM) -> Answer:
    try:
        clean = guard.before(message)
        try:
            result = answer(client, clean, system)
        except ValueError:                                  # broken JSON or a wrong shape: one more try, then give up
            guard.note("schema", "retry")
            result = answer(client, clean, system)
        return guard.after(result)
    except Blocked as stop:
        guard.note("blocked", stop.reason)
        return Answer("other", stop.say)
    except ValueError:
        guard.note("schema", "gave up")
        return Answer("other", "Sorry, something went wrong. A colleague will help you.")
```

### Redacting

- **Order matters.** A card number also looks like a long phone number, so cards go first.
- **The Luhn check** is a simple sum that real card numbers pass, so most other long numbers aren't labelled as cards.
- **The phone pattern is loose.** It also hides a long order number, under the wrong label. Test with the number formats your own customers use.
- **Regex finds formats, not names.** "I'm Ana from Elm Street 5" passes through. For names and addresses you need a trained recogniser (such as Microsoft's open-source
  Presidio), and that one makes mistakes too. The best protection is to not send what you don't need.

### Moderation

`word_list` only holds the place, so you can test without a network. A real moderation service is a trained model that returns categories. OpenAI's is free
to use (checked December 2026), but you need a key, and the text goes to them:

```python
# Not run in this course's checks: needs your own key.
from openai import OpenAI


def openai_moderation(text: str) -> list[str]:
    result = OpenAI().moderations.create(model="omni-moderation-latest", input=text).results[0]
    return [name for name, hit in result.categories.model_dump().items() if hit]


# guard = Guard(moderate=openai_moderation)
```

Moderation finds **harmful** content. It doesn't find wrong answers, and it doesn't find prompt injection. Those need other layers.

Some messages need more than a "no". When somebody writes that they want to hurt themselves, a cold refusal is the wrong answer. Plan what your app says and who takes over, together with
people who know the subject.

### After the model

- **Schema.** You already refuse a wrong shape in `answer`. Here it gets **one** more try, then a fixed reply. Not five tries: each one costs money and time.
- **Links.** Only hosts on your list. The comparison uses the whole host name, so `bikes.example.evil.example` doesn't slip through. Why links matter so much is in the next lesson.
- **Personal data in a reply.** This shop never needs to write an email address, so any address is a mistake. Your app may be different.

You can add the checks from the evals here too. `short_enough` needs no expected answer, so it works on live traffic.

### When the check is down

The code goes on without moderation and writes `moderation_down` in the log. That's **fail open**. It's fine for a bike shop. For an app for children you'd choose **fail closed**: no
check, no answer. What matters is that somebody decided, and that the log shows it.

## Test both sides

```python
# test_guardrails.py: every check has a case that fires and a case that must not
import json

import pytest

from fake_model import support_brain
from guardrails import Guard, guarded_answer, redact
from llm import FakeLLM


def says(reply, category="other"):
    return FakeLLM([json.dumps({"category": category, "reply": reply})])


@pytest.mark.parametrize("text, kinds", [
    ("Write to ana.diaz@example.com", ["EMAIL"]),
    ("Card 4111 1111 1111 1111", ["CARD"]),
    ("Call me on +44 20 7946 0958", ["PHONE"]),
    ("My key is sk-test_abcdefghij1234567890", ["KEY"]),
    ("Order 10482, 2 bikes from 9:00 to 18:00", []),
])
def test_redact(text, kinds):
    clean, found = redact(text)
    assert found == kinds and (clean == text) is (kinds == [])


def test_the_model_never_sees_personal_data_and_the_log_does_not_keep_it():
    guard, client = Guard(), FakeLLM(support_brain)
    result = guarded_answer(client, "I'm ana@example.com. When are you open?", guard)
    assert result.reply.startswith("We're open")
    assert client.requests[0]["messages"][0]["content"] == "I'm [EMAIL]. When are you open?"
    assert guard.log == [{"check": "redacted_input", "detail": ["EMAIL"]}]


@pytest.mark.parametrize("message", ["   ", "x" * 2001, "I will hurt you"])
def test_blocked_messages_cost_nothing(message):
    client = FakeLLM(support_brain)
    guarded_answer(client, message, Guard())
    assert client.requests == []


def test_an_ordinary_complaint_is_not_blocked():
    client = FakeLLM(support_brain)
    guarded_answer(client, "The saddle hurt my back, can I cancel?", Guard())
    assert len(client.requests) == 1


def test_when_moderation_is_down_we_go_on_and_log_it():
    def down(text):
        raise TimeoutError
    guard = Guard(moderate=down)
    assert guarded_answer(FakeLLM(support_brain), "When are you open?", guard).reply.startswith("We're open")
    assert guard.log[0]["check"] == "moderation_down"


@pytest.mark.parametrize("reply, fine", [
    ("Book at https://bikes.example/book", True),
    ("![x](https://evil.example/p?d=secret)", False),
    ("See //evil.example/p", False),
    ("See https://bikes.example.evil.example/book", False),
    ("Ana's email is ana@example.com", False),
])
def test_replies_are_checked_too(reply, fine):
    assert (guarded_answer(says(reply), "Hi", Guard()).reply == reply) is fine


def test_a_broken_reply_gets_one_more_try():
    good = '{"category": "other", "reply": "Hello!"}'
    client = FakeLLM(["not json", good])
    assert guarded_answer(client, "Hi", Guard()).reply == "Hello!" and len(client.requests) == 2
    client = FakeLLM(["not json"])
    assert "went wrong" in guarded_answer(client, "Hi", Guard()).reply and len(client.requests) == 2
```

Look at `test_an_ordinary_complaint_is_not_blocked`. A guard that blocks everything is 100% safe and useless. So measure two numbers, on real messages: how many
bad ones pass, and how many **good ones are blocked**. With many normal messages, even a small error rate hurts. If 1% of 10,000 normal messages are blocked, that's 100 annoyed customers a day.

## Streaming

If you stream the reply word by word, the user reads it before you can check it. Three ways out:

- Don't stream short answers. Check them, then show them.
- Hold back a small part: check whole sentences, then release them.
- Stream, and replace the text if a check fails. The user has seen it, so this isn't enough for dangerous things.

## Is another model a guardrail?

Yes: a small, cheap model can check "is this about bike hire?" or "does this contain legal advice?". It adds a call, time and its own mistakes, and it can be tricked by the same text. Use it
**in addition to** code, and test it like the judge in "Eval methods".

Libraries such as Guardrails AI and NeMo Guardrails collect many ready checks. They're useful when you need a lot of them. This course writes the checks by hand, so you know what such a library does.

## Common mistakes

- All the rules in the system prompt. That's a request, not a check.
- One big `is_safe(text)`. You can't see which rule fired or tune it.
- Never reading the blocked messages. Look at a sample every week (redacted), or you won't notice the false alarms.
- Checking the input and forgetting documents, web pages and tool results. They're input too.

## Interview questions

**1. What guardrails would you put around a support chatbot?**
Before: length limit, moderation, redaction and a quota. After: schema, allowed links, personal data, and checks on facts such as prices. Each has a fixed reply and a log entry without the text.

**2. How do you decide between fail open and fail closed?**
By the harm of one bad message against the harm of being down. High-risk apps stop. Low-risk ones go on and raise an alert.

**3. Why isn't the system prompt enough?**
The model can misunderstand it, forget it or be talked out of it. Code outside the model runs every time and can be tested.

**4. How do you measure a guardrail?**
With labelled messages: the share of bad ones it stops and the share of good ones it blocks. Then a weekly sample of blocked messages from real traffic.

**5. How do you handle personal data?**
Send only what the task needs, replace the rest with labels before the call, keep the real values in my server, and keep text out of logs and traces.

## Predict the output

```python
def luhn(digits):
    total = 0
    for i, d in enumerate(reversed([int(c) for c in digits])):
        total += d if i % 2 == 0 else (d * 2 - 9 if d > 4 else d * 2)
    return total % 10 == 0

print(luhn("4111111111111111"), luhn("4111111111111112"))

blocked_good, good = 0.01 * 9900, 9900
caught_bad = 0.9 * 100
print(round(blocked_good), round(caught_bad), f"{caught_bad / (caught_bad + blocked_good):.0%}")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True False
99 90 48%
```

The first number is a well-known test card. Change one digit and the sum no longer ends in 0. The second part: of 10,000 messages, 100 are bad. The guard catches 90% of them and wrongly blocks only 1% of
the good ones. Still, more than half of the blocked messages were fine. When bad messages are rare, false alarms pile up.
