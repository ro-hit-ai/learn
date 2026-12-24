# The take-home task: small, finished and explained

## 5-minute revision card

**Key rules**

- Before you start: how many hours, until when, what may I use (also AI), and who will read it?
- First the smallest version that works from start to end. Then tests. Then, only with time left, one extra.
- Stop at the agreed time. Write down what you left out, and why.
- The README is half of the result: how to run it, what you assumed, what you'd do next.
- Bad input doesn't crash the program, and it doesn't disappear either. It's counted and named.

**3 gotchas**

- Three days for a task of four hours. They'll notice, and they'll expect it from you every week.
- A project that only starts on your computer.
- `rows = [r for r in rows if r.isdigit()]`: 14 rows are gone, and nobody ever hears about it.

**3 interview one-liners**

- *Why didn't you do X?* I had four hours and chose Y first, because without it X has no value. It's in the README under "next".
- *Did you use AI?* Yes, for these parts, as you allowed. I checked it with these tests.
- *What if the file is a hundred times bigger?* This version reads everything into memory. I'd go through it line by line, and I'd measure first.

---

**Track:** AI Engineer · **Interview prep: getting the job (optional)**.

## Mental model

A **trial day in a kitchen**. Nobody expects a menu with seven courses. They give you onions and eggs and watch: do you read the order, is the plate finished on time, is your place clean, and do you say so when something was off? A simple omelette, hot and on time, wins against half a wedding cake.

## Before you begin

Send one short message with your questions. That's part of the task, and it's normal.

> Thank you for the task. Three short questions: Is there a number of hours I should stay within? May I use an AI assistant, and should I say where? If something in the data is unclear, may I decide and write it down?

**Is it fair?** A few hours are common. If it's several days, or looks like real work for their product, you may ask whether it's paid, offer a smaller part, or show an existing project in its place. You may also say no.

**Check the data.** Don't send it to a hosted model unless they allow it. It could be real.

## A plan for four hours

| Time | What | Done when |
|---|---|---|
| 0:00 to 0:20 | read twice, write down assumptions | you can say the result in one sentence |
| 0:20 to 1:30 | the smallest way from input to output | one command shows a result |
| 1:30 to 2:30 | tests and bad input | the ugly rows are counted |
| 2:30 to 3:00 | **one** extra | only if everything before is done |
| 3:00 to 3:40 | README | a stranger can start it |
| 3:40 to 4:00 | fresh folder, follow your own README | it works there |

The last twenty minutes find more errors than an extra feature. Do them.

## Worked example: ugly data

The task: "Here's an export of support tickets. How long do they take for each product?" It sounds like one line of code. Look at the file first.

```python
import csv
import io

EXPORT = """id,product,minutes
1,App,30
2,app ,50
2,app ,50
3,Web,soon
4,,20
5,Web,40
"""


def load(text):
    good, rejected, seen = [], [], set()
    for number, row in enumerate(csv.DictReader(io.StringIO(text)), start=2):       # line 1 has the names
        product = row["product"].strip().lower()
        if not product:
            rejected.append((number, "no product"))
        elif not row["minutes"].isdecimal():
            rejected.append((number, "minutes isn't a number"))
        elif row["id"] in seen:
            rejected.append((number, "same id again"))
        else:
            seen.add(row["id"])
            good.append({"id": row["id"], "product": product, "minutes": int(row["minutes"])})
    return good, rejected


good, rejected = load(EXPORT)
print(len(good), "used,", len(rejected), "rejected")
for number, why in rejected:
    print(f"  line {number}: {why}")
```

```text
3 used, 3 rejected
  line 4: same id again
  line 5: minutes isn't a number
  line 6: no product
```

- **Half of the rows are bad**, and the report says so. That's perhaps the most important result for the person who asked.
- **"App" and "app " are one product.** That's an assumption. It belongs in the README.
- **Is "the same id again" really an error?** Perhaps the ticket was opened twice. You can't know, so decide, count, and write it down.

## The README of a take-home

```text
# Ticket times

Reads the export and shows the median time for each product.

Run:   python report.py tickets.csv
Test:  python -m pytest -q

Result: App 40 minutes (2 tickets), Web 40 (1). 3 of 6 rows couldn't be used, see below.

I assumed
- "App" and "app " are the same product
- a second row with the same id is a copy

Left out, because of the time
- reading very large files line by line
- a chart

Time: about 4 hours. I used an AI assistant for the first version of the tests and checked them by hand.
```

Short, and every sentence helps the reader. (The last line is an example. Write what's true for you.)

## If it's an AI task

- **It has to run without a key.** Use a fake model as the default, like in all your projects. Say clearly that the fake was used, and what that means for the results.
- **Bring ten test questions**, with two that have no answer. Hardly anybody does that. It's what the job is about.
- **Give the cost** of one question as an estimate, with the calculation.
- **Leave out the key.** Check `git log` before you send it.

## The conversation afterwards

Often they'll ask you to change something while they watch. So you need to know every line. Prepare three things: the decision you're least sure of, what breaks first with more data, and what you'd delete.

## Common mistakes

- Beginning with the framework, the folders and the Docker file. After two hours there's no result.
- Changing the task into one that you find more interesting.
- Silent decisions. The same decision, written down, is a strength.
- One commit, "final". Five small ones show how you work.

## Interview questions

**1. What would you do with two more hours?**
The first point under "left out" in my README, and I can say why it comes first.

**2. Why the median and not the average?**
One ticket that was open for a week pulls the average up. The median shows the usual case. If the long ones matter, I'd show them separately.

**3. How do you know that your result is right?**
I calculated a small example by hand and made it a test. And used plus rejected rows give the number of rows in the file.

**4. An AI assistant wrote part of it. How did you check it?**
I read each line, wrote the test cases for the ugly rows myself, and removed what I couldn't explain.

**5. The task was unclear here. Why didn't you ask?**
Best case: I did ask. Otherwise: I couldn't reach anybody, so I took the simpler reading, wrote it down, and kept it in one place where it's easy to change.

## Predict the output

```python
from statistics import mean, median

minutes = [30, 40, 50, 600]
print(median(minutes), mean(minutes))
print("40".isdecimal(), " 40".isdecimal(), "-5".isdecimal(), "".isdecimal())
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
45.0 180
True False False False
```

One long ticket makes the average four times as high as the median. `isdecimal` accepts only digits: a space, a minus sign or an empty text give `False`. So these rows are rejected and counted, and they don't crash `int()`.
