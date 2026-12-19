# What machine learning is

## 5-minute revision card

**Key rules**

- In ordinary code you write the rules. In machine learning you give **examples**, and the computer finds the rule.
- **Features** are what you know before you decide. The **label** is the answer you want to predict.
- **Supervised**: the examples have labels. **Unsupervised**: they don't, and you look for groups or odd ones.
- Split the data: **train** to learn, **validation** to choose, **test** once at the end.
- Compare with a **baseline** that does almost nothing. If you can't beat it, you have no model.

**3 gotchas**

- **Leakage**: a feature that wouldn't exist yet at the moment of the decision. The score is wonderful and the product is useless.
- Looking at the test set again and again. Then it's no longer a test.
- A random split for data that has a time order. You'd learn from tomorrow to predict yesterday.

**3 interview one-liners**

- *Supervised or unsupervised?* With labels you predict an answer; without labels you look for structure, such as groups of customers.
- *Why three sets?* Train fits the model, validation chooses between models, and test tells you honestly how good the chosen one is.
- *What's data leakage?* Information from the future, or from the test set, gets into training, so the score is too good.

---

**Track:** AI Engineer · **Light ML foundations (stretch)**. Optional, and it runs on an ordinary laptop.

## Mental model

A **new baker** learns when bread is done. You could write a rule: "35 minutes". Or the baker looks at two hundred loaves, each marked "good" or "raw", and gets a feeling for colour, sound and
weight. Colour and weight are the features. "Good" or "raw" is the label. And the exam uses loaves the baker has never seen. With the old ones you'd only test the memory.

## Why an AI engineer needs this

You mostly call models that others trained. But three things from this module come back every week:

- **Evaluation.** Train and test sets, precision and recall, overfitting your prompt to your own examples: it's the same thinking as in "Why evals".
- **Choosing the small tool.** A cancelled booking can be predicted by a model that fits in a few kilobytes, answers in under a millisecond and costs nothing per call. You don't need an LLM for a table of numbers.
- **Talking to data scientists** and answering interview questions.

## The words

| Word | Meaning | In the bike shop |
|---|---|---|
| example, row | one case from the past | one booking |
| feature | something you know **before** you decide | days booked ahead, hours, price |
| label, target | the answer | cancelled or kept |
| model | a function from features to an answer, with numbers inside | |
| training, fitting | choosing those numbers with the examples | |
| inference | using the finished model on a new case | |

## Kinds of problem

| Kind | The answer is | Example |
|---|---|---|
| **classification** (supervised) | one of a few classes | will this booking be cancelled? |
| **regression** (supervised) | a number | how many bikes on Saturday? |
| **clustering** (unsupervised) | a group you didn't name before | which customers behave alike? |
| **anomaly detection** (often unsupervised) | unusual or not | a payment that looks strange |

An LLM is trained by a clever kind of supervised learning. The label is simply the next token, so the text labels itself. That's called **self-supervised**.

## Three piles

```text
all data  ->  train (about 70%)  |  validation (15%)  |  test (15%)
               the model learns      you compare          one honest
               from these            your ideas           look at the end
```

Why isn't one test set enough? Suppose you try 50 settings and keep the one with the best test score. Some of that score is luck, and you picked the luckiest. So you choose with the validation set, and open the test set once. The
lesson "Overfitting" shows a better way for small data.

How you cut matters too:

- **Time**: if you predict the future, train on January to October and test on November. Never mix.
- **Groups**: ten bookings of the same customer belong in **one** pile. Otherwise the model recognises the customer.
- **Rare classes**: keep the same share of them in each pile (that's called a stratified split).

## Leakage, the expensive mistake

You predict cancellations, and the score is 99%. Then you notice the feature `refund_amount`. Only cancelled bookings have a refund, and it's written **after** the cancellation. On the day you need the prediction, that field is empty.

For each feature ask: **do I have this value at the moment I decide?** Other leaks are quieter: duplicates in train and test, or an average calculated from all rows before the split.

## Worked example: learn from the nearest neighbours

The simplest model that really learns: to judge a new booking, find the 3 most similar old ones and let them vote.

```python
# nearest.py
import random

# 40 past bookings: (days booked ahead, hours), and whether the customer cancelled
rng = random.Random(3)
rows = []
for _ in range(40):
    cancelled = rng.random() < 0.4
    ahead = rng.gauss(20, 5) if cancelled else rng.gauss(8, 5)
    rows.append(((round(max(0, ahead), 1), rng.randint(1, 8)), "cancelled" if cancelled else "kept"))

rng.shuffle(rows)
train, test = rows[:30], rows[30:]          # the model never sees `test` while it learns


def predict(train, x, k=3):
    """Look at the k most similar past bookings and take the majority."""
    by_distance = sorted(train, key=lambda row: (row[0][0] - x[0]) ** 2 + (row[0][1] - x[1]) ** 2)
    votes = [label for _, label in by_distance[:k]]
    return max(set(votes), key=votes.count)


right = sum(predict(train, x) == label for x, label in test)
labels = [label for _, label in train]
baseline = max(set(labels), key=labels.count)
print("model:   ", right, "of", len(test))
print("baseline:", sum(label == baseline for _, label in test), "of", len(test), f"(always says {baseline})")
print("booked 25 days ahead:", predict(train, (25, 3)))
print("booked 2 days ahead: ", predict(train, (2, 3)))
```

```text
model:    10 of 10
baseline: 6 of 10 (always says kept)
booked 25 days ahead: cancelled
booked 2 days ahead:  kept
```

Line by line:

- **The data is made up in code**, with a pattern we know: bookings made long before are cancelled more often. That's a good way to test a method before you trust it with real data.
- **`train` and `test` are cut once**, after shuffling with a fixed seed, so you get the same result tomorrow.
- **The baseline always gives the most common answer.** Being right 6 out of 10 times needs no model at all.
- **10 of 10 looks perfect, but the test has only 10 rows.** One other shuffle could give 8. You know this from golden sets: small tests give rough numbers.

This method, **k-nearest neighbours**, is also what vector search does: find the closest examples. In RAG you did it with embeddings.

One weakness: distance adds up days and hours as if they were the same. If you add the price in cents, it would drown both. The next lesson fixes that with scaling.

## When not to use machine learning

- A rule is enough ("free cancellation up to 24 hours").
- You have 30 examples, or no labels and nobody who could write them.
- Nobody can say what they would do differently with the prediction.
- A wrong answer is serious, and you couldn't explain it to the person it hurts.

## Common mistakes

- Starting with the model. Start with the decision it should help with, then the data, then the baseline.
- Reporting a score without the baseline. "90% right" is bad when 95% of the rows have the same label.
- Scaling, filling gaps or choosing features on **all** data before the split.
- Believing a score that's too good. Look for the leak first.

## Interview questions

**1. Explain supervised and unsupervised learning with an example each.**
Supervised has labelled examples: past bookings marked cancelled or kept, to predict the next one. Unsupervised has no labels: grouping customers by how they use the shop.

**2. Why do you split data into train, validation and test?**
The model learns from train. I compare models and settings on validation. Test is used once at the end, because any set I make choices with stops being an honest measure.

**3. What's data leakage? How do you find it?**
Training uses information that isn't available at prediction time, or rows from the test set. I get suspicious when a score is too good. Then I check when each feature is written, look for duplicates, and make sure every preparation step was fitted on train only.

**4. How would you split sales data to predict next month?**
By time: train on the older months, validate on a later one, test on the latest. A random split would let the model see the future.

**5. When would you use a small classic model and not an LLM?**
For tables with numbers and clear labels. It's faster, cheaper, easier to test and can run anywhere. An LLM fits when the input is free text and the task changes often.

## Predict the output

```python
labels = ["kept"] * 95 + ["cancelled"] * 5
guess = max(set(labels), key=labels.count)
print(guess, sum(l == guess for l in labels) / len(labels))

train, test = {1, 2, 3, 4, 5, 6}, {6, 7, 8}
print(train & test, len(test - train))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
kept 0.95
{6} 2
```

A "model" that never finds a single cancellation is right 95% of the time. That's why accuracy needs a baseline next to it. Row 6 is in both sets, so it's a leak, and only two test rows are honest.
