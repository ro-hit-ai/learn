# Evals: how you know your AI feature works

## 5-minute revision card

**Key rules**

- An **eval** is a test for a system that can give many right answers: fixed inputs, a way to judge each output, and a score.
- Start by **reading** 50 to 100 real outputs. The failures you find tell you what to measure.
- A **golden set** is a small, reviewed list of inputs with what a good answer must contain. Begin with 20 to 50 cases.
- Every bug a user reports becomes a new case. The set grows, and the same bug can't come back quietly.
- Change one thing, run the set, compare. Without that, "the new prompt feels better" is all you have.

**3 gotchas**

- Testing only the questions you thought of while writing the prompt. The app already handles those.
- One average that hides everything: 92% overall, 40% for refunds.
- Tuning the prompt on the same cases you report. Keep some cases aside.

**3 interview one-liners**

- *Why aren't unit tests enough?* The same input can give different, equally good text, so you judge properties of the answer and measure rates.
- *What's error analysis?* Reading real outputs, naming what went wrong in each, counting the names, and fixing the biggest group first.
- *What makes a good golden set?* Real inputs, all the important kinds, the hard and the unanswerable ones, reviewed by someone who knows the subject.

---

**Track:** AI Engineer · **Evaluation and production**.

## Mental model

A **driving test**. The examiner doesn't ask whether you feel ready. There's a route with a roundabout, a hill and a bad
crossing, because that's where people fail. There's a sheet with things to check. Some mistakes cost a point, and one kind ends
the test at once. And everybody drives the same route, so the results can be compared.

## Why ordinary tests aren't enough

`assert answer == "We open at 9:00."` fails on "Our doors open at 9 am", which is just as good. Three things are different here:

| Ordinary code | A feature with a model |
|---|---|
| one right output | many right outputs, and many that are almost right |
| the same input gives the same output | the output can change from run to run, and when the provider updates a model |
| it crashes when it's broken | it answers politely when it's broken |

You still write ordinary tests for your own code: parsing, limits, tools. The fake model is for those. **Evals** measure the other
part, the quality of the answers.

## Step 1: look at the data

Don't begin with a metric. Begin with a table of real inputs and outputs, and read them. For each bad one, write **one sentence** about
the first thing that went wrong:

| Question | Reply | What went wrong |
|---|---|---|
| Can I take my dog? | Yes, no problem! | promised something we never said |
| Is there a student discount? | Of course! | promised something we never said |
| When do I get my deposit back? | In 5 working days. | right text, sorted as a booking |
| Do you have child seats? | Sure, two sizes. | promised something we never said |

Then group the sentences and count them. This is **error analysis**:

```python
from collections import Counter

labels = ["made-up promise", "made-up promise", "wrong category", "made-up promise"]
for label, n in Counter(labels).most_common():
    print(f"{label:16} {n}  {n / len(labels):.0%}")
```

Now you know what to do this week. No list of standard metrics would have told you. Ready-made scores such as "helpfulness 4.2 of 5"
look scientific, but they don't say what to fix.

Who should read? Someone who knows the subject. For a shop, that's the person at the counter, not only the programmer.

## Step 2: write down what good means

Turn each group of failures into a question with a yes or no answer:

- Does the reply say only what's in the facts?
- Is the category right?
- Does a message about broken brakes always get "stop riding"?

**Yes or no beats a score from 1 to 5.** Two people agree far more often on "did it promise something we never said?" than on "is it a 3
or a 4?".

## Step 3: build a golden set

One case is an input plus what a good answer must have. As JSON Lines, one case on each line:

```json
{"id": "electric-price", "input": "What does an electric bike cost?", "category": "booking", "must_match": ["\\b9 euros"], "tags": ["price"]}
{"id": "dog", "input": "Can I take my dog on the bike?", "category": "other", "must_match": ["don't know|colleague"], "tags": ["unknown"]}
```

Where do cases come from?

1. **Real traffic** is best: typos, two questions in one message, other languages. Remove personal data first.
2. **Bugs.** Every report becomes a case before you fix it.
3. **People who know the subject**, for rare but important situations.
4. **A model can suggest variations** ("the same question from an angry customer"). Read and correct every one. Generated questions are
   often too clean and too similar.

What to cover:

- each kind of request, with more cases where mistakes cost more
- questions with **no answer** in your data. The right reply is "I don't know", and many apps fail exactly here
- long, short, rude and confusing input
- messages that try to trick the model (there's a whole lesson on that soon)

**Tags** are what make the set useful later. They let you say "refunds: 40%" and not only "all: 92%".

### How many?

Twenty good cases today are better than 500 next month. But know what a small number can tell you. With 20 cases, one case is 5
points. A move from 85% to 90% is one answer, which can be luck. With 200 cases it's ten answers.

### Two piles

Use most cases while you improve the prompt (the **development** pile). Keep some that you look at only before a release (the **held-out**
pile). If the first says 95% and the second 70%, you fitted the prompt to the questions you could see.

## Eval-driven development

1. Collect failures and write the cases. The score is bad. Good, now it's measured.
2. Change **one** thing: the prompt, the model, the search, a tool.
3. Run the set. Look at what got fixed **and** what broke.
4. Keep the change or drop it. Write down the score and the version.
5. Ship, watch real traffic, find new failures, go to 1.

Offline evals (this lesson and the next two) run before a release. **Online** signals come after it: thumbs down, "talk to a person",
the same question asked twice, refunds. They're noisy, but they show problems your set doesn't have yet.

## Common mistakes

- Starting with a tool or a dashboard before reading fifty outputs.
- Only easy cases. A set that always scores 100% teaches you nothing.
- Changing the prompt, the model and the search at once. If the score moves, you don't know why.
- Expected answers written by the model you're testing.
- A golden set with real names and phone numbers in Git.

## Interview questions

**1. How would you evaluate a new support chatbot before launch?**
I'd read a sample of real questions with the bot's answers, name and count the failures, and turn the big groups into yes/no checks. Then
I'd build a golden set with tags, including questions without an answer, run it on every change and require 100% on safety cases.

**2. Why start with error analysis and not with a metric?**
A standard metric measures what somebody else thought was important. Reading shows how this product fails, and counting shows what to
fix first.

**3. How big should the golden set be?**
Start with 20 to 50 well-chosen cases and grow it from bugs. The size decides which differences you can trust: with 20 cases one answer moves
the score by 5 points.

**4. What's the difference between offline and online evaluation?**
Offline runs a fixed set before a release, so versions can be compared. Online watches real use, such as thumbs down or handovers to a person.
Online problems become offline cases.

**5. Your eval score is 98% but users complain. What happened?**
The set doesn't look like real traffic any more, or it checks the wrong property. I'd read recent real conversations and add those failures.

## Predict the output

```python
rows = [("price", True), ("price", True), ("price", True), ("price", True), ("refund", False),
        ("refund", True), ("hours", True), ("hours", True), ("hours", True), ("hours", True)]

print(f"all {sum(ok for _, ok in rows) / len(rows):.0%}")
for tag in ("hours", "price", "refund"):
    some = [ok for t, ok in rows if t == tag]
    print(tag, f"{sum(some) / len(some):.0%}", len(some))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
all 90%
hours 100% 4
price 100% 4
refund 50% 2
```

`True` counts as 1, so the sum is the number of passes. The average looks fine, and every second refund is wrong. But there are only two
refund cases, so the next step is to add more of them, not to celebrate or to panic.
