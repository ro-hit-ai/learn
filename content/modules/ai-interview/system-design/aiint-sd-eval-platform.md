# System design: an evaluation and monitoring platform

## 5-minute revision card

**Key rules**

- Two loops: **before** the release (golden sets) and **after** it (real traffic). They feed each other.
- Every result belongs to versions: prompt, model, data, judge.
- Compare the **same** cases, one by one. The average hides what broke.
- Small sets have big margins: 80 of 100 means somewhere between 72% and 88%.
- A judge model is a measuring device. Check it against people.

**3 gotchas**

- A platform that shows 40 charts, and nobody decides anything with them.
- Changing the judge's prompt, and then comparing with last month.
- Real questions of customers in a golden set, with their names.

**3 interview one-liners**

- *What's the first thing you'd build?* A file of cases, a script, and a red build. The platform comes when several teams need it.
- *What do you sample?* All errors and bad ratings, plus a fixed share of the rest.
- *Online or offline?* Offline says if it's good enough to try. Online says if it helps.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

A **bakery that checks its bread twice**. In the morning someone tastes each kind before the shop opens. In the evening they look at what was returned, and why. A returned loaf becomes tomorrow's morning test. If the morning is always fine and bread still comes back, the morning test looks at the wrong thing.

## Worked example: "Ten teams build AI features. Design evals and monitoring for them."

### 1. Questions

Who uses it? (Developers on each change, product managers once a week.) What's being built? (Chats, summaries, agents.) What decision does it support? (Release or not, and which model.) How many requests? (1 million a day.) May texts be stored? (Only without personal data, for 30 days.)

### 2. The parts

```text
golden sets (versioned) ---> runner ---> checks and judge ---> results ---> gate in CI
        ^                                                          |
        |                                                          v
   new cases  <--- people rate a sample <--- traces of real use -> dashboards, alarms
```

### 3. What's stored

| Thing | Fields |
|---|---|
| case | id, input, what must be true, tags, where it came from, version of the set |
| run | commit, prompt version, model, judge version, time, who |
| result | run, case, answer, passed, which check failed, tokens, time |
| trace | steps, models, tools, cost, rating, versions |

With the versions you can answer the most important question: **what changed?**

### 4. Checks, cheapest first

1. Code: valid JSON, contains the price, under 200 words, the right tool was called.
2. Comparison with a known answer.
3. A judge model with a clear scale, for tone and completeness.
4. People, for a sample, and for checking the judge.

**Is the judge right?** Let two people rate 100 answers. Compare people with each other first: if they agree in only 80% of cases, the judge can't do better in a way you'd notice. Then compare the judge with them. Repeat after each change of its prompt or model.

### 5. Is it really better?

Version A has 80 of 100, version B has 84. Luck? The margin for one of them is about ±8 points. So look at the **pairs**:

```text
failed before, passes now:  9
passed before, fails now:   5        -> 14 cases changed, 9 against 5. A coin could do that.
```

Read those five. If one of them is a safety case, the release stops, whatever the average says. And with more cases the margin shrinks slowly: four times as many for half the margin.

### 6. Real traffic

- **Every request**: numbers such as cost, time, errors, refused, fallback, tool calls.
- **A sample for the judge**: 1 million requests times a judge is expensive. 1% is 10,000 a day, enough to see changes.
- **Always keep** errors, bad ratings, very long runs. They're rare, and the sample would miss them.
- **Choose by a hash of the id**, not by chance. Then all steps of one conversation are kept or dropped together.

Alarms need a reason to wake somebody: error rate, p95, cost per hour, a drop of the judge's score over a day compared with last week. An alarm for each single bad answer is turned off after two days.

### 7. The loop

Each week somebody reads 50 bad answers and gives each a short label: wrong source, old data, too long, refused for no reason. The biggest group becomes the next task, and five of its cases go into the golden set, with invented names. **This hour is the most useful part of the whole platform.**

### 8. What first?

One team, a JSONL file, a runner in CI, and traces with versions. The second team shows what's really common. Build the shared platform then.

## Common mistakes

- Starting with a dashboard.
- One score for everything: 0.83. Nobody knows what to do with it.
- The same cases for improving the prompt and for judging it.
- No owner. Golden sets get old like documentation.

## Interview questions

**1. How big should a golden set be?**
Start with 30 to 50 that cover the important kinds. To see a difference of 5 points with confidence I need several hundred. And I'd always rather have 50 good ones than 500 copied ones.

**2. The judge says it's better, users say it's worse.**
I believe the users, and look at what they complain about. Often the judge likes long, polite answers. I compare it with people again and add the missing kind of case.

**3. How do you test an agent?**
The end first: is the task done, in a state I can check? Then the way: steps, cost, forbidden tools. I don't demand one exact path, since several can be right.

**4. How do you find problems that aren't in your set?**
Traces: unusual lengths, many repeated questions, low ratings, questions that resemble nothing in the set. And reading. There's no replacement for reading.

**5. What do you do about personal data in traces?**
Remove what can be found automatically before storing, keep texts for a short time, give few people access, and write down who looked. Cases for the golden set are rewritten with invented details.

## Predict the output

```python
import math

for total in (100, 400):
    p = 0.8
    print(total, round(1.96 * math.sqrt(p * (1 - p) / total), 3))

a = [True, True, False, False]
b = [False, True, True, True]
print(sum(a), sum(b), [i for i, (x, y) in enumerate(zip(a, b)) if x and not y])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
100 0.078
400 0.039
2 3 [0]
```

Four times the cases, half the margin. Version B is better on average, and it broke case 0. That's the one to read.
