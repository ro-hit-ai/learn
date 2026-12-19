# Metrics: how good is a classifier?

## 5-minute revision card

**Key rules**

- The **confusion matrix** comes first: how many of each kind of right and wrong.
- **Precision**: of those I flagged, how many were right? **Recall**: of those I should have found, how many did I find?
- They pull against each other. A lower limit finds more and is wrong more often.
- **F1** is high only when both are high. **ROC-AUC** judges the ranking, without choosing a limit.
- Choose the limit by what the two kinds of mistake **cost**, on the validation set.

**3 gotchas**

- Accuracy with a rare class. 99% right, and not one fraud found.
- Saying "precision" without saying for which class.
- A great ROC-AUC on very rare cases, while most of the alarms are false. Look at precision too.

**3 interview one-liners**

- *When do you care more about recall?* When missing a case is worse than a false alarm: broken brakes, fraud, illness.
- *When more about precision?* When each alarm is expensive or annoying, such as blocking a customer's message.
- *What does an AUC of 0.5 mean?* The model ranks no better than tossing a coin.

---

**Track:** AI Engineer · **Light ML foundations (stretch)**. Optional, and it runs on an ordinary laptop.

## Mental model

A **fishing net**. Recall asks: how many of the fish in the lake did I catch? Precision asks: how much of my catch is fish, and how much is old boots? A net with tiny holes catches every fish and every boot. The size of the holes is the limit you choose.

## The four boxes

We look for cancelled bookings (1 = cancelled):

| | Model says 1 | Model says 0 |
|---|---|---|
| **really 1** | true positive (TP): found | false negative (FN): missed |
| **really 0** | false positive (FP): false alarm | true negative (TN): rightly left alone |

The second word is what the model **said**. The first word is whether it was right.

```text
accuracy  = (TP + TN) / all          how often right?
precision = TP / (TP + FP)           can I believe an alarm?
recall    = TP / (TP + FN)           how many did I find?
F1        = 2 * P * R / (P + R)      both together
```

F1 isn't the ordinary average. With precision 1.0 and recall 0.1 the average is 0.55, which sounds fair. F1 is 0.18, and that's closer to the truth.

You've used two of these before. In "RAG evaluation", recall@k is the share of the right documents you found. In "Eval methods", `bad_caught` is the judge's recall for bad answers.

## Worked example: ten bookings, three limits

```python
# metrics.py
def confusion(actual, predicted):
    """Counts of (true positives, false positives, false negatives, true negatives). 1 is the class we look for."""
    pairs = list(zip(actual, predicted, strict=True))
    return pairs.count((1, 1)), pairs.count((0, 1)), pairs.count((1, 0)), pairs.count((0, 0))


def scores(actual, predicted):
    tp, fp, fn, tn = confusion(actual, predicted)
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {"accuracy": (tp + tn) / len(actual), "precision": precision, "recall": recall, "f1": f1}


def roc_auc(actual, chances):
    """How often does a random positive get a higher chance than a random negative? A tie counts half."""
    positives = [c for a, c in zip(actual, chances, strict=True) if a == 1]
    negatives = [c for a, c in zip(actual, chances, strict=True) if a == 0]
    wins = sum((p > n) + 0.5 * (p == n) for p in positives for n in negatives)
    return wins / (len(positives) * len(negatives))


# 10 bookings: did they cancel, and what chance did the model give?
actual = [1, 1, 1, 0, 0, 0, 0, 0, 0, 0]
chances = [0.9, 0.7, 0.3, 0.8, 0.4, 0.2, 0.2, 0.1, 0.1, 0.1]
for limit in (0.25, 0.5, 0.85):
    predicted = [int(c >= limit) for c in chances]
    s = scores(actual, predicted)
    print(f"limit {limit}: {confusion(actual, predicted)}", " ".join(f"{k} {v:.2f}" for k, v in s.items()))
print("always 0:", {k: round(v, 2) for k, v in scores(actual, [0] * 10).items()})
print("ROC-AUC:", round(roc_auc(actual, chances), 2))
```

```text
limit 0.25: (3, 2, 0, 5) accuracy 0.80 precision 0.60 recall 1.00 f1 0.75
limit 0.5: (2, 1, 1, 6) accuracy 0.80 precision 0.67 recall 0.67 f1 0.67
limit 0.85: (1, 0, 2, 7) accuracy 0.80 precision 1.00 recall 0.33 f1 0.50
always 0: {'accuracy': 0.7, 'precision': 0.0, 'recall': 0.0, 'f1': 0.0}
ROC-AUC: 0.86
```

Look at the column `accuracy`: **0.80 every time**. The three versions are completely different in practice:

- **0.25** finds every cancellation, and 2 of 5 alarms are false. Good if an alarm means a friendly message.
- **0.5** is in the middle.
- **0.85** is never wrong when it warns, and it misses two of three. Good if an alarm means giving the bike to someone else.

And "always 0" has an accuracy of 0.70 without doing anything.

## Choose the limit by cost

Put a price on each mistake. A missed cancellation costs 80 euros, a needless call costs 2:

```text
limit 0.25:  2 false alarms * 2 + 0 missed * 80 =   4 euros
limit 0.5:   1 * 2 + 1 * 80                     =  82 euros
limit 0.85:  0 * 2 + 2 * 80                     = 160 euros
```

Now the choice is easy to explain to anybody. If nobody can give you the prices, ask: "How many false alarms would you accept to find one more?" That's the same question in kinder words. Choose the limit on the **validation** set, and report the test set once.

## ROC-AUC: how good is the ranking?

The chance is more than yes or no. It puts the bookings in an order. ROC-AUC asks: if I take one cancelled and one kept booking at random, how often does the cancelled one get the **higher** chance?

- 1.0: always. A limit exists that separates them perfectly.
- 0.5: like a coin.
- below 0.5: the order is upside down. Look for swapped labels.

In the example it's 0.86: of 3 × 7 = 21 pairs, 18 are in the right order. The name comes from a curve that shows recall against the share of false alarms for every limit. The area under it is the same number as the share of right pairs.

AUC is good for comparing two models before you choose a limit. It doesn't tell you which limit, and it doesn't say if a "70%" is really 70%.

### Rare cases

Suppose 1 of 1,000 payments is fraud. A model with recall 0.9 and only 1% false alarms sounds excellent. In 100,000 payments it finds 90 of 100 frauds, and 999 innocent people get an alarm. Precision: 8%. So for rare cases look at precision and recall, or at the **precision-recall curve**
(`average_precision_score` in scikit-learn).

## More than two classes

With booking, refund, repair and other you calculate precision and recall **for each class**. To get one number:

- **macro** average: each class counts the same. Small classes matter.
- **weighted** or **micro**: each row counts the same. Big classes decide.

A bad macro value next to a good micro value says: the small classes don't work.

## In scikit-learn

```python
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score

print(confusion_matrix(actual, predicted))          # rows: really 0, really 1. Columns: said 0, said 1
print(classification_report(actual, predicted))     # precision, recall and F1 for each class
print(roc_auc_score(actual, chances))               # needs the chances, not 0 and 1
```

Careful: scikit-learn puts class 0 first, so the true negatives are at the top left. Check the order before you read numbers out in a meeting.

## Numbers instead of classes

For regression:

| Metric | Says | Note |
|---|---|---|
| MAE (mean absolute error) | average size of a mistake, in your unit | easy to explain |
| RMSE | like MAE, but big mistakes weigh more | higher than MAE if a few errors are huge |
| R² | how much better than always guessing the average: 1 is perfect, 0 is no better | can be negative on new data |

## Common mistakes

- Giving `roc_auc_score` the classes 0 and 1. It works, and the number is wrong for your purpose.
- Choosing the limit on the test set.
- One number in the report. Show the confusion matrix and how many cases each class has.
- "Recall went up!", without saying what happened to precision.

## Interview questions

**1. Explain precision and recall without formulas.**
Precision: when the model raises an alarm, how often is it right? Recall: of all real cases, how many does it find?

**2. 99% accuracy on fraud detection. Are you happy?**
Not yet. If 1% of payments are fraud, a model that never says fraud gets 99%. I'd look at the confusion matrix, precision and recall for the fraud class.

**3. How do you choose the threshold?**
From the cost of a false alarm and of a missed case, on validation data. Then I check it on the test set and watch it in production, because the share of real cases can change.

**4. What does ROC-AUC measure, and when does it mislead?**
The chance that a random positive ranks above a random negative. With very rare positives it can look great while precision is poor, so I also look at the precision-recall curve.

**5. Your guardrail blocks harmful messages. Which metric matters?**
Recall for harmful messages, and the share of good messages it blocks, because good ones are far more common. I'd set a limit for each and not hide them in one F1.

## Predict the output

```python
fraud, normal = 100, 99_900
found = 90
false_alarms = round(normal * 0.01)
print(false_alarms, round(found / (found + false_alarms), 2), found / fraud)

p, r = 1.0, 0.1
print((p + r) / 2, round(2 * p * r / (p + r), 2))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
999 0.08 0.9
0.55 0.18
```

The model finds 90% of the fraud, and 92% of its alarms are false, because normal payments are so much more common. The second line shows why F1 isn't a plain average: a recall of 0.1 pulls it down.
