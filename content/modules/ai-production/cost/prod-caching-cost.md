# Caching and cost: pay once, and know who spends

## 5-minute revision card

**Key rules**

- An **exact cache** returns the saved reply when the whole request is the same. The key holds everything that changes the answer: model, prompt, messages, settings.
- A **semantic cache** matches questions that are similar. It saves more and can be wrong, so it's only for public answers that fit everybody.
- **Prompt caching** is different: the provider still writes a new answer, and the repeated start of your prompt costs about a tenth.
- Write down the cost of every call with user and feature. You can't cut what you can't see.
- Check the budget **before** the call, with the worst case. After the call the money is gone.

**3 gotchas**

- A shared cache that hands Ana's answer to Ben. Put the user or tenant in the key when the answer is personal.
- "City bike" and "cargo bike" are 0.89 similar and have different prices.
- Caching a cut-off reply or a refusal. Then everybody gets it for an hour.

**3 interview one-liners**

- *Response cache or prompt cache?* A response cache skips the call. A prompt cache makes the repeated part of the input cheaper.
- *How do you invalidate a cache?* With a time limit, and with the prompt version or a data version in the key.
- *First step to cut an LLM bill?* Split the cost by feature and user. Usually one or two places make most of it.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **coffee shop**. An exact cache is a finished order on the shelf: same order, hand it over. A semantic cache is a waiter who says "that's nearly a latte, take it", which is fine until someone has an allergy. Prompt caching is
the hot machine: each coffee is made fresh, only faster and cheaper. And the ledger is the till roll, which shows who drank what.

The "Caching" lesson of today's plan covers the general ideas (time limits, stale data). This one adds what's special about models.

## Two caches you write yourself

```python
# cache.py: don't pay twice for the same answer. One exact cache, and one for questions that mean the same.
import hashlib
import json
import math
import re
import threading
import time
from collections import OrderedDict
from dataclasses import replace

from llm import Reply, Usage


class ExactCache:
    """Wraps a client. The key is the whole request, so any change to the prompt or the model is a new entry."""

    def __init__(self, inner, ttl: float = 3600, max_items: int = 1000, clock=time.monotonic):
        self.inner, self.ttl, self.max_items, self.clock = inner, ttl, max_items, clock
        self.model = getattr(inner, "model", "unknown")
        self.items: OrderedDict[str, tuple[float, Reply]] = OrderedDict()
        self.hits = self.misses = 0
        self.lock = threading.Lock()

    def complete(self, messages, **kwargs):
        request = json.dumps([self.model, messages, kwargs], sort_keys=True, default=str)
        key = hashlib.sha256(request.encode()).hexdigest()
        with self.lock:
            saved = self.items.get(key)
            if saved and self.clock() - saved[0] < self.ttl:
                self.hits += 1
                self.items.move_to_end(key)
                return replace(saved[1], usage=Usage())         # a hit uses no tokens
            self.misses += 1
        reply = self.inner.complete(messages, **kwargs)
        if reply.stop_reason == "end":                          # never keep a cut-off reply or a refusal
            with self.lock:
                self.items[key] = (self.clock(), reply)
                self.items.move_to_end(key)
                if len(self.items) > self.max_items:
                    self.items.popitem(last=False)              # drop the one that was used longest ago
        return reply


def words_vector(text: str) -> dict[str, float]:
    """A free stand-in for an embedding model: it counts words, so it knows nothing about meaning."""
    words = re.findall(r"[a-z0-9]+", text.lower())
    counts = {w: words.count(w) for w in set(words)}
    size = math.sqrt(sum(c * c for c in counts.values())) or 1.0
    return {w: c / size for w, c in counts.items()}


def similarity(a: dict[str, float], b: dict[str, float]) -> float:
    return sum(v * b.get(w, 0.0) for w, v in a.items())


class SemanticCache:
    """Returns a saved answer for a question that is close enough. Only for public answers that fit everybody."""

    def __init__(self, threshold: float, embed=words_vector):
        self.threshold, self.embed = threshold, embed
        self.items: list[tuple[str, dict[str, float], str]] = []

    def put(self, question: str, answer: str) -> None:
        self.items.append((question, self.embed(question), answer))

    def get(self, question: str) -> tuple[str, str, float] | None:
        """(answer, the saved question it came from, similarity) or None."""
        vector = self.embed(question)
        scored = [(similarity(vector, v), q, a) for q, v, a in self.items]
        best = max(scored, default=None)
        return (best[2], best[1], round(best[0], 2)) if best and best[0] >= self.threshold else None
```

**The exact cache** wraps a client, like `TracedLLM`. Details that matter:

- **The key is the whole request**, as sorted JSON, hashed. Change the prompt, the model or the schema and you get a new entry. So a new prompt version can't serve old answers.
- **The time limit (`ttl`)** is how long you can live with an old answer. Opening hours: a day. Free bikes: don't cache.
- **Only complete replies are saved.** `max_tokens` and `refusal` are not.
- **A hit reports zero tokens**, so the costs stay honest.
- It lives in one process. With several servers, put it in a shared store such as Redis.

Does your key need the user? If the prompt contains personal data (a name, the orders), the request already differs for each user. The danger is the semantic cache, and keys made only from the question.

**The semantic cache** compares meaning. This version uses word counts instead of an embedding model, so it runs for free. Look at what it finds for a saved question, "How much does a city bike cost per hour?":

| New question | Similarity | Same answer? |
|---|---|---|
| How much does a **cargo** bike cost per hour? | 0.89 | **no** |
| How much does an electric bike cost per hour? | 0.78 | **no** |
| What's the hourly price of a city bike? | 0.33 | yes |

The wrong one scores highest. A real embedding model does much better on the last line. But the first two stay a problem there too, because the sentences really are similar. Similar isn't the same as "has the same answer". So:

- use it for a small set of public questions (an FAQ), never for personal or changing data
- pick the threshold with labelled pairs, and measure **wrong hits**, not only the hit rate
- log the saved question with each hit, so you can check it later

In many apps, a better search or a button with the ten most common questions gives the same saving without the risk.

## Prompt caching, in numbers

You saw the settings in "Cost and latency". The short version: put what never changes first (tools, rules, documents), what changes last, and check the cached tokens in the usage.

When does it pay? With Claude, writing to the cache costs about 1.25 times the normal input price, and reading about 0.1 times. Two requests with the same 5,000-token start cost 1.25 + 0.1 = 1.35 units instead of 2. So it already pays with the second request, if
that one comes before the entry expires. If each start is used only once, you pay 25% extra for nothing.

Our shop prompt has about 100 tokens. That's far below the minimum length that providers cache, so there's nothing to gain here. Don't add text to reach the minimum.

## The ledger and the budget

```python
# costs.py: write down what every call costs, stop people at a limit, and show where the money goes.
import sqlite3
import threading
import time
from datetime import UTC, datetime

# Dollars per million tokens, checked December 2026. Prices change, so keep them in this one place.
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "gpt-6-luna": (0.10, 0.50), "qwen3:0.6b": (0.0, 0.0), "fake-model": (0.10, 0.50)}


class OverBudget(Exception):
    pass


def cost(model: str, input_tokens: int, output_tokens: int) -> float:
    price_in, price_out = PRICES[model]                 # an unknown model is an error, not a free call
    return (input_tokens * price_in + output_tokens * price_out) / 1_000_000


class Ledger:
    def __init__(self, path: str = ":memory:", clock=time.time):
        self.db, self.clock = sqlite3.connect(path, check_same_thread=False), clock
        self.lock = threading.Lock()                    # a web app writes from several threads
        self.db.execute("""CREATE TABLE IF NOT EXISTS calls
            (day TEXT, user TEXT, feature TEXT, model TEXT, tokens_in INTEGER, tokens_out INTEGER, dollars REAL)""")

    def today(self) -> str:
        return datetime.fromtimestamp(self.clock(), UTC).date().isoformat()

    def add(self, user: str, feature: str, model: str, usage) -> None:
        with self.lock, self.db:
            self.db.execute("INSERT INTO calls VALUES (?,?,?,?,?,?,?)", (
                self.today(), user, feature, model, usage.input_tokens, usage.output_tokens,
                cost(model, usage.input_tokens, usage.output_tokens)))

    def spent(self, user: str | None = None) -> float:
        """Dollars spent today, by one user or by everybody."""
        row = self.db.execute("SELECT TOTAL(dollars) FROM calls WHERE day = ? AND (? IS NULL OR user = ?)",
                              (self.today(), user, user)).fetchone()
        return row[0]

    def report(self, column: str) -> list[tuple]:
        """(name, calls, tokens, dollars) for each feature, user, model or day. The most expensive comes first."""
        if column not in ("feature", "user", "model", "day"):           # a column name can't be a ? parameter
            raise ValueError(column)
        sql = (f"SELECT {column}, COUNT(*), SUM(tokens_in + tokens_out), ROUND(SUM(dollars), 6) "     # noqa: S608 (checked above)
               f"FROM calls GROUP BY {column} ORDER BY SUM(dollars) DESC, {column}")
        return self.db.execute(sql).fetchall()


class BudgetedLLM:
    """Wraps a client for one user and one feature. It checks the budget before the call and writes the cost after it."""

    def __init__(self, inner, ledger: Ledger, user: str, feature: str, per_user: float = 0.01, total: float = 1.0):
        self.inner, self.ledger, self.user, self.feature = inner, ledger, user, feature
        self.model, self.per_user, self.total = inner.model, per_user, total

    def complete(self, messages, *, system=None, max_tokens=300, **kwargs):
        # The worst case: about 3 characters for each token, and a reply that uses all of max_tokens.
        text = (system or "") + "".join(str(m.get("content", "")) for m in messages)
        worst = cost(self.model, len(text) // 3 + 1, max_tokens)
        if self.ledger.spent(self.user) + worst > self.per_user:
            raise OverBudget(f"user {self.user} reached the daily limit")
        if self.ledger.spent() + worst > self.total:
            raise OverBudget("the app reached its daily limit")
        reply = self.inner.complete(messages, system=system, max_tokens=max_tokens, **kwargs)
        self.ledger.add(self.user, self.feature, self.model, reply.usage)
        return reply
```

- **Prices live in one place**, with the date you checked them. An unknown model raises an error. A default of 0 would make your most expensive mistake invisible.
- **`spent` before, `add` after.** The check uses the worst case: the whole prompt plus all of `max_tokens`. So a user can't go over the limit with one huge request. That's why an honest `max_tokens` matters.
- **Two limits.** One per user, so one person can't use it all. One for the whole app, because an attacker can make a thousand accounts.
- **Several requests at once** can still pass the check together, before any of them is written down. The limit can be passed by a few calls. If that's not acceptable, reserve the worst case first and correct it afterwards. And always set a hard limit in
  the provider's console too.
- **`column` is checked against a list**, because a column name can't be a `?` parameter.

For real traffic use your normal database instead of a local file. A container forgets its files at every release.

## The order of the wrappers

```python
client = ExactCache(model)                                   # shared by everybody
mine = BudgetedLLM(client, ledger, user="ana", feature="chat")    # one for each request
```

The ledger is outside the cache, so cached answers are counted as calls with zero cost. You see how much the cache saves. The other way round, hits would be invisible.

## A small dashboard

```python
# cost_demo.py: 300 questions from 20 people, with and without a cache
import random

from cache import ExactCache
from costs import BudgetedLLM, Ledger
from evals import load_cases
from fake_model import support_brain
from llm import FakeLLM
from support import answer

questions = [c["input"] for c in load_cases()]
for cached in (False, True):
    rng, ledger, model = random.Random(7), Ledger(), FakeLLM(support_brain)     # noqa: S311 (not for security)
    client = ExactCache(model) if cached else model
    for n in range(300):
        feature = "chat" if n % 3 else "email"
        answer(BudgetedLLM(client, ledger, f"user-{rng.randrange(20)}", feature), rng.choice(questions))
    print("cache" if cached else "no cache", f"| {len(model.requests)} model calls | ${ledger.spent():.5f}")
    for name, calls, tokens, dollars in ledger.report("feature"):
        print(f"   {name:6} {calls:4} calls {tokens:7} tokens  ${dollars:.5f}")
```

```text
$ python cost_demo.py
no cache | 300 model calls | $0.00604
   chat    200 calls   24018 tokens  $0.00403
   email   100 calls   12043 tokens  $0.00202
cache | 12 model calls | $0.00024
   chat    200 calls     950 tokens  $0.00016
   email   100 calls     491 tokens  $0.00009
```

300 questions and only 12 different ones, so the cache looks fantastic. **Real people don't repeat themselves word for word**, so expect a far lower hit rate in a chat. Exact caches shine in other places: nightly jobs that run again, evals, the same document summarised for many readers.

What to put on a real dashboard: dollars per day, by feature; **dollars per successful answer** (a cheap model that needs three tries isn't cheap); the ten most expensive users; hit rate; tokens per request over time. A slow rise there often means that the history
or the prompt is growing.

```python
# test_costs.py: a clock you can move makes time easy to test
import pytest

from cache import ExactCache, SemanticCache
from costs import BudgetedLLM, Ledger, OverBudget, cost
from fake_model import support_brain
from llm import FakeLLM, Reply, Usage

ASK = [{"role": "user", "content": "When are you open?"}]


class Clock:
    now = 1_000_000.0

    def __call__(self):
        return self.now


def test_the_same_request_is_paid_once():
    model = FakeLLM(["a", "b"])
    cache = ExactCache(model)
    first, second = cache.complete(ASK), cache.complete(ASK)
    assert first.text == second.text == "a" and second.usage == Usage() and len(model.requests) == 1
    cache.complete(ASK, system="other rules")
    assert len(model.requests) == 2                         # a new prompt is a new key


def test_entries_get_old():
    clock, model = Clock(), FakeLLM(["a", "b"])
    cache = ExactCache(model, ttl=60, clock=clock)
    cache.complete(ASK)
    clock.now += 61
    assert cache.complete(ASK).text == "b"


def test_a_full_cache_drops_the_oldest():
    model = FakeLLM(["x"])
    cache = ExactCache(model, max_items=2)
    for text in "abca":
        cache.complete([{"role": "user", "content": text}])
    assert len(model.requests) == 4 and len(cache.items) == 2


def test_a_cut_off_reply_is_not_saved():
    cache = ExactCache(FakeLLM([Reply("Your depo", "m", "max_tokens"), "Your deposit is released in 5 days."]))
    cache.complete(ASK)
    assert cache.complete(ASK).text.endswith("5 days.")


def test_a_semantic_cache_can_be_confidently_wrong():
    loose, strict = SemanticCache(threshold=0.8), SemanticCache(threshold=0.95)
    for cache in (loose, strict):
        cache.put("How much does a city bike cost per hour?", "4 euros")
    assert strict.get("how much does a city bike cost per hour") is not None
    assert loose.get("What's the hourly price of a city bike?") is None                 # the same question, missed
    hit = loose.get("How much does a cargo bike cost per hour?")
    assert hit is not None and hit[0] == "4 euros" and hit[2] == 0.89                   # wrong price, high similarity
    assert strict.get("How much does a cargo bike cost per hour?") is None


def test_cost_and_unknown_models():
    assert cost("claude-haiku-5-5", 1_000_000, 1_000_000) == pytest.approx(0.60)
    with pytest.raises(KeyError):
        cost("some-new-model", 1, 1)


def test_a_user_over_budget_is_stopped_before_the_call():
    ledger, model = Ledger(), FakeLLM(support_brain)
    ana = BudgetedLLM(model, ledger, "ana", "chat", per_user=0.0005)
    with pytest.raises(OverBudget):
        for _ in range(1000):
            ana.complete(ASK)
    calls = len(model.requests)
    assert 0 < calls < 1000 and ledger.spent("ana") <= 0.0005
    BudgetedLLM(model, ledger, "ben", "chat", per_user=0.0005).complete(ASK)            # others can go on
    assert len(model.requests) == calls + 1


def test_the_budget_starts_again_the_next_day():
    clock = Clock()
    ledger = Ledger(clock=clock)
    ledger.add("ana", "chat", "fake-model", Usage(1000, 1000))
    assert ledger.spent("ana") > 0
    clock.now += 86_400
    assert ledger.spent("ana") == 0 and len(ledger.report("day")) == 1


def test_reports_only_group_by_known_columns():
    with pytest.raises(ValueError):
        Ledger().report("user; DROP TABLE calls")
```

## Cutting the bill, in order

1. Find the biggest feature in the ledger.
2. Send less: shorter history, fewer search results, no unused tools.
3. Ask for less: shorter answers. Output costs five times as much as input with the models in this course.
4. Cache the start of the prompt.
5. Try a smaller model, or lower effort, for the easy requests. **Run your evals** to see what you lose.
6. Use the batch API for work that can wait, at about half price.

Check the price page for jumps. For example, `claude-haiku-5-5` costs five times as much for prompts over 100,000 tokens (checked December 2026).

## When this goes wrong in production: one line that tripled the bill

> **Invented example.** The company and all numbers are made up. The technical cause is real.

**What happened.** The daily model bill goes from 40 to 130 dollars. The number of users is the same, all evals are green, and nobody has complained.
It's noticed eleven days later, on the invoice.

**The first idea, and why it was wrong.** "Somebody is abusing the bot." But the ledger shows that the increase is spread evenly over all users.
That speaks for a change in the app, not for one person.

**The cause.** Customers had asked "Are you open now?", so somebody added a helpful first line to the system prompt: the current time, with seconds. After
that, no two requests were the same, and no two prompts had the same start. Both caches stopped working, without any error:

```python
import hashlib

RULES = "You answer questions for a bike shop."

def hits(make_prompt, requests=100):
    seen, count = set(), 0
    for second in range(requests):
        text = make_prompt(second) + "When are you open?"
        key = hashlib.sha256(text.encode()).hexdigest()
        count += key in seen
        seen.add(key)
    return count

print(hits(lambda s: RULES))                          # 99
print(hits(lambda s: f"Time: 12:00:{s}\n{RULES}"))    # 0
```

**The fix.** Move the time behind everything that stays the same, so the provider's prompt cache works again. For your own exact cache that isn't enough, because
its key is the whole request. So add the time only to questions that need it, or let the model ask for it with a tool.

**What would have shown it earlier?** Two things, both cheap. A test that builds the system prompt twice, some seconds apart, and compares the two. And an alarm on
**dollars per request** and on the hit rate. Evals look at the quality of the answers, and the quality was fine.

**Your turn.** What else changes with each request and might sneak into the start of a prompt? Find three examples.

## Common mistakes

- A semantic cache in front of questions about "my order".
- No time limit, so last year's price lives for ever.
- Watching the total only. A 30% rise can be success (more users) or a bug (a loop).
- A budget that stops the app with an error 500. Say it kindly: "You've reached today's limit. It starts again at midnight."

## Interview questions

**1. Which kinds of caching do you know for LLM apps?**
An exact response cache with the whole request as key, a semantic cache for similar questions, and the provider's prompt caching for repeated prefixes. The first two skip the call, the last makes it cheaper.

**2. What are the risks of a semantic cache?**
Wrong hits: "city bike" and "cargo bike" are similar and have different answers. And leaks, if an answer for one user is given to another. I use it only for public, stable answers and measure wrong hits.

**3. What belongs in the cache key?**
Everything that can change the answer: model, system prompt or its version, messages, tools, schema, settings, and the tenant or user if the answer is personal.

**4. How do you stop one user from causing a huge bill?**
A daily budget per user and one for the app, checked before the call with the worst-case cost, plus rate limits, `max_tokens` and a hard limit at the provider.

**5. The LLM bill doubled this month. What do you do?**
Split it by feature, model and user, and compare calls and tokens per call with last month. More calls means traffic or a loop. More tokens per call means a longer history, prompt or output.

## Predict the output

```python
write, read, normal = 1.25, 0.10, 1.0
for n in (1, 2, 10):
    print(n, round(write + read * (n - 1), 2), normal * n)

cache = {}
def ask(user, question):
    key = question.lower().strip(" ?")
    return cache.setdefault(key, f"order of {user}")

print(ask("ana", "Where is my order?"))
print(ask("ben", "where is my order"))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 1.25 1.0
2 1.35 2.0
10 2.15 10.0
order of ana
order of ana
```

Prompt caching costs more for one request and pays from the second on. The second part is a real kind of leak: the key has no user, so Ben sees Ana's order.
