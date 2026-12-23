# The improvement loop: from bad answers to better ones

## 5-minute revision card

**Key rules**

- One round: **collect** signals, **read** a sample, **name** the kinds of errors, fix the biggest one, **measure**, release, start again.
- Few people click the thumbs. Use what they **do**: ask again, call a person, copy the answer, leave.
- Each repaired error becomes a test case. The golden set grows from real life.
- Synthetic cases fill gaps. They don't replace real ones, and a person looks through them.
- Keep a part of the cases aside that you never look at while you work.

**3 gotchas**

- Reading only the thumbs down. The worst error is a wrong answer that nobody noticed.
- A model writes the test questions from the same page that holds the answer, with the same words. Search then looks brilliant.
- Working on the same 50 cases for three months. In the end the prompt fits these 50 and nothing else.

**3 interview one-liners**

- *What do you do with thumbs down?* They're a pointer to where I read. They aren't a quality number.
- *What's synthetic data good for?* For rare cases, and for the start when there are no users yet.
- *How do you avoid overfitting a prompt?* With held-out cases, and with fresh ones from production each month.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

A **restaurant kitchen**. The good chef doesn't only read reviews. They look at the plates that come back: what's left on them? If the potatoes are left on twenty plates, it's the potatoes, not the guests. They change one thing, look at the plates for a week, and write it down. A new dish from the test kitchen goes on the menu only after somebody who didn't cook it has tasted it.

## Which signals do you have?

| Signal | What it often means | Careful |
|---|---|---|
| thumbs down | wrong, or right and unwelcome | "no refund" gets many of them |
| the same question again, in other words | the answer didn't help | some people are just thorough |
| "I want to talk to a person" | the bot is stuck | or a habit |
| "I can't find that" | a gap in your pages | or an attack |
| an answer copied or sent on | useful | nobody has checked if it was right |
| **nothing** | unknown | most chats, and here the silent errors hide |

So read from **each** group, also from the last one.

## Worked example: choose what to read

```python
# review.py: a reading list for Monday morning, and test cases that don't repeat.
import random
import re


def reason(chat):
    if chat["rating"] < 0:
        return "thumbs down"
    if not chat["found"]:
        return "nothing found"
    if chat["asked_again"]:
        return "asked again"
    return "no signal"


def reading_list(chats, per_reason, seed=0):
    """The same number from each group, picked at random. Each chat has exactly one reason."""
    groups = {}
    for chat in chats:
        groups.setdefault(reason(chat), []).append(chat["id"])
    rng = random.Random(seed)
    return {name: sorted(rng.sample(ids, min(per_reason, len(ids)))) for name, ids in sorted(groups.items())}


def words(text):
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def add_cases(golden, new, limit=0.7):
    """Keep only questions that aren't nearly the same as one we already have."""
    kept = list(golden)
    for question in new:
        w = words(question)
        if all(len(w & words(k)) / len(w | words(k)) < limit for k in kept):
            kept.append(question)
    return kept


rng = random.Random(1)
chats = [{"id": n, "rating": -1 if n % 25 == 0 else 0, "found": n % 11 != 0, "asked_again": rng.random() < 0.1}
         for n in range(1, 301)]
picked = reading_list(chats, per_reason=3)
print({name: len(ids) for name, ids in picked.items()}, "of", len(chats))
print(add_cases(["When do you open?"], ["When do you open ?", "when do you open today?", "Can I bring my dog?"]))
```

```text
{'asked again': 3, 'no signal': 3, 'nothing found': 3, 'thumbs down': 3} of 300
['When do you open?', 'Can I bring my dog?']
```

- **The same number from each group**, though "no signal" has most of the chats. You want to find kinds of errors, not to estimate shares. If you want to know "how many percent are wrong", you need a random sample of **all** chats. Never mix up the two.
- **A fixed seed** lets your colleague see the same list.
- **Counting shared words** is a simple test for "nearly the same". An embedding model finds more. Both make mistakes, so look at what was thrown out now and then.

## Reading and naming

Read thirty chats, and write one sentence about each: what's wrong? Only then make groups from your sentences. If you begin with ready-made groups ("hallucination", "tone"), you'll only find those. You know this from "Why evals?" in module F. What's new is that you do it **every week**, for an hour, and that the list of groups gets a number next to each name.

Then take the group with the largest **damage**, not the longest list. Five wrong prices weigh more than thirty answers that are too long.

## Synthetic cases

When you have no users yet, or a case is rare, a model can write questions. So that they're worth something:

1. **Give it a person, not only a page.** "A tourist, in a hurry, writes in bad English, wants to know if a child seat costs extra."
2. **Forbid the words of the page.** Real customers write "kid's chair" and not "child seat attachment".
3. **Ask for cases without an answer**, and for unclear ones.
4. **Filter**: throw out duplicates and those that no person would ask. Expect to delete many.
5. **Mark them** as synthetic, and report them separately. If synthetic cases pass 95% and real ones 70%, you know which number counts.

The model that writes the question shouldn't be the only one to judge the answer. It finds its own style convincing.

## Keep something back

Split the cases: some to **work** with (you may read them), and some **held out** (you see only the total). If the first number rises and the second doesn't, you've learned the cases by heart. The split must be stable: a case may never change sides just because you added new ones. You'll build that in the assignment.

## Privacy

Chats contain names, addresses, sometimes an illness. Before anybody reads: mask them, limit who has access, delete after a fixed time, and tell your users what you do. A test case doesn't need the real name. "Ana" works as well.

## Common mistakes

- Collecting feedback and never reading it.
- Three changes at once. Then nobody knows which one helped.
- Fixing a single complaint with a new sentence in the prompt. After fifty of them, the rules contradict each other.
- Fine-tuning before the simple errors (missing pages, wrong prices) are repaired.

## Interview questions

**1. You have 10,000 chats a week. How do you find the important errors?**
Groups by signal, a few from each, including those without a signal. I read them, name the errors, count them, weigh them by damage. And a random sample for the real error rate.

**2. How useful are thumbs up and down?**
As a pointer, yes. As a number they're skewed: few people click, mostly the annoyed ones, and a right but unwelcome "no" gets thumbs down too.

**3. How do you create a test set without users?**
From talks with the people who answer today, from old mails, and from synthetic questions with different persons. A person checks all of them. After the launch, real ones replace them.

**4. How do you prevent a prompt from being tuned to the test set?**
Held-out cases that nobody reads while working, a stable split, and new cases from production each month.

**5. When is an error "done"?**
When there's a test for it that failed before and passes now, the other tests are still green, and the group has become smaller in production.

## Predict the output

```python
chats = {"thumbs down": 12, "no signal": 9_000}
wrong = {"thumbs down": 9, "no signal": 0.03}
print(wrong["thumbs down"] / chats["thumbs down"])
print(round(chats["no signal"] * wrong["no signal"]))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.75
270
```

Three quarters of the thumbs down are real errors, 9 of 12. But if only 3% of the silent chats are wrong, that's 270. Whoever reads only complaints sees 9 of 279 errors.
