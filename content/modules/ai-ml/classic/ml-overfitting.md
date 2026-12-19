# Overfitting

## 5-minute revision card

**Key rules**

- **Overfitting**: excellent on the training rows, poor on new ones. The model learned the noise by heart.
- **Underfitting**: poor on both. The model is too simple, or the features don't hold the answer.
- Always look at **two** numbers: the error on train and the error on new data. The gap tells you which problem you have.
- **Cross-validation** gives each row a turn in the test part, so a small data set is used well.
- **Regularisation** makes big weights expensive. A setting, such as `alpha`, says how expensive.

**3 gotchas**

- Choosing a setting with the test set. That's overfitting too, only slower.
- In scikit-learn a bigger `alpha` (Ridge) means **more** regularisation, and a bigger `C` (LogisticRegression) means **less**.
- Expecting more data to fix underfitting. A straight line stays straight with a million rows.

**3 interview one-liners**

- *Bias and variance?* Bias is error from a model that's too simple. Variance is error from a model that changes a lot when the training rows change.
- *How do you fix overfitting?* More data, a simpler model, fewer features, regularisation, or stopping earlier.
- *Why cross-validation?* One split can be lucky. Five splits give an average, and show how much it moves.

---

**Track:** AI Engineer · **Light ML foundations (stretch)**. Optional, and it runs on an ordinary laptop.

## Mental model

Two **students** before an exam. One learned last year's answers by heart: 100% on the old paper, lost on the new one. That's overfitting. The other read only the headings: weak on both papers. That's underfitting. You want the student who understood the idea.
And you can only see who that is with questions nobody has seen.

## Two ways to be wrong

| | Error on train | Error on new data | What helps |
|---|---|---|---|
| **underfitting** (high bias) | high | high, about the same | a more flexible model, better features, less regularisation |
| **overfitting** (high variance) | low | much higher | more data, a simpler model, more regularisation |
| **good** | low | a little higher | stop, and go home |

Where do the names come from? Imagine you train the same kind of model on ten different samples of days.

- **Bias**: all ten are wrong in the same way. A straight line can't follow a curve, whichever days you pick.
- **Variance**: the ten models disagree wildly. Each one followed the accidents of its own sample.

Making a model more flexible lowers the bias and raises the variance. So the error on new data goes down first, and later it goes up again. The bottom of that valley is what you look for.

There's a third part, the **noise**: things your features don't know. A school trip rents 20 bikes. No model sees that coming, and an error far below the noise on the train rows is a warning sign, not a success.

## Worked example: hires and temperature

People rent more bikes when it's warm, and fewer when it's too hot. So the truth is a curve. We fit curves with more and more bends: a polynomial of degree 1 (a straight line), 2 and 15.

```python
# curves.py
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import KFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler


def make_days(n, seed):
    """Hires by temperature: more when it's warm, fewer when it's too hot. Plus noise."""
    rng = np.random.default_rng(seed)
    temp = rng.uniform(0, 35, n)
    return temp.reshape(-1, 1), 100 - 0.2 * (temp - 24) ** 2 + rng.normal(0, 8, n)


def curve(degree, alpha):
    return make_pipeline(PolynomialFeatures(degree, include_bias=False), StandardScaler(), Ridge(alpha=alpha))


X, y = make_days(25, seed=0)                # few days, so it's easy to learn them by heart
X_new, y_new = make_days(500, seed=99)      # days the model has never seen

print("degree  train  new days")
for degree in (1, 2, 15):
    model = curve(degree, alpha=1e-9).fit(X, y)
    print(f"{degree:6} {mean_absolute_error(y, model.predict(X)):6.1f} {mean_absolute_error(y_new, model.predict(X_new)):9.1f}")

folds = KFold(5, shuffle=True, random_state=0)
print("\ndegree 15, more and more regularisation (5 folds, only the 25 days)")
for alpha in (1e-9, 0.01, 1, 100):
    errors = -cross_val_score(curve(15, alpha), X, y, cv=folds, scoring="neg_mean_absolute_error")
    new = mean_absolute_error(y_new, curve(15, alpha).fit(X, y).predict(X_new))
    print(f"alpha {alpha:<6} error {errors.mean():6.1f}  new days {new:6.1f}")
```

```text
degree  train  new days
     1   19.2      18.8
     2    5.5       7.1
    15    4.9      21.1

degree 15, more and more regularisation (5 folds, only the 25 days)
alpha 1e-09  error   15.1  new days   21.1
alpha 0.01   error    8.4  new days    7.1
alpha 1      error   11.8  new days    9.1
alpha 100    error   33.5  new days   20.7
```

**The first table:**

- **Degree 1** is wrong by about 19 on both. It underfits: a line can't bend.
- **Degree 2** has the right shape. 5.5 on train, 7.1 on new days. The noise alone makes about 6.4, so nobody can do much better.
- **Degree 15** has the **best** train error of the three, 4.9, and the **worst** error on new days, 21.1. If you only looked at the train error, you'd pick it.

**The second table** keeps all 15 bends and makes big weights expensive:

- With nearly no regularisation it's bad, with a bit (0.01) the error on new days drops from 21.1 to 7.1.
- With too much (100), the model can hardly use its weights at all. Now it underfits.
- The column `error` uses **only the 25 days**, by cross-validation. It picks 0.01, the same as the new days would. In real life you don't have 500 new days to ask.

## Cross-validation

With 25 rows, a test set of 5 says almost nothing. So give every row a turn:

```text
fold 1:  [test] train  train  train  train   -> error 1
fold 2:  train  [test] train  train  train   -> error 2
fold 3:  train  train  [test] train  train   -> error 3
fold 4:  train  train  train  [test] train   -> error 4
fold 5:  train  train  train  train  [test]  -> error 5        average = your estimate
```

You train five models and throw them all away. They only answer the question "how good is this **recipe**?". Then you train the chosen recipe on all training rows.

- Five or ten folds are usual. More folds cost more time.
- Look at the spread as well. `8, 8, 9, 8, 9` and `2, 3, 2, 30, 5` have about the same average, and the second one has a problem in one fold.
- **The preparation belongs inside.** If the scaler saw all rows, every fold has a leak. A pipeline does this right.
- For time data use `TimeSeriesSplit`: train on the past, test on what follows. For rows that belong together, use `GroupKFold`.
- Does the test set go away? No. If you compared 50 settings with cross-validation, the winner was also a bit lucky. Keep a test set for the end if you have enough rows.

## Regularisation

A normal model asks only: how wrong am I? A regularised model asks: how wrong am I, **plus** how big are my weights?

```text
to make small = error on train + alpha * (sum of squared weights)
```

Wild curves need huge weights that cancel each other out. If weights cost something, the model only uses a bend that helps a lot.

| Name | Penalty | Effect |
|---|---|---|
| **L2, Ridge** | squares of the weights | all weights get smaller |
| **L1, Lasso** | sizes of the weights | some become exactly 0, so features drop out |

Scale the features first. Otherwise the penalty hits a feature only because of its unit.

Other models have other brakes: the depth of a tree, fewer rounds of boosting, and in neural networks **dropout** (switch off random neurons while training) and **early stopping** (stop when the validation error goes up again).

`GridSearchCV` in scikit-learn tries a list of settings with cross-validation, and keeps the best one.

## You can overfit without training anything

You write a prompt, look at 20 golden cases, change a word, look again, forty times. In the end all 20 are right, and real users are unhappy. You've learned those 20 by heart, **through the prompt**.

The cure is the same: keep some cases you don't look at while you change the prompt, and check them before a release. Public benchmarks have the same illness when the questions end up in the training data of a model.

## Common mistakes

- Celebrating 99% on train.
- Taking a bigger model first. Often the features are the problem.
- Changing five things at once. Then nobody knows what helped.
- Reporting the cross-validation score of the winner as if it were a test.

## Interview questions

**1. How do you see that a model overfits?**
The error on train is much lower than on validation data. I'd draw both against model size or the amount of data. With overfitting the gap shrinks as I add data.

**2. Explain the bias-variance tradeoff.**
A simple model is wrong in the same way each time: bias. A flexible one follows the accidents of its sample: variance. Total error has both plus noise, and I look for the model size where the sum is smallest.

**3. What's the difference between L1 and L2?**
L1 adds the sizes of the weights and can make some exactly zero, so it also selects features. L2 adds the squares and shrinks all of them smoothly.

**4. Why must scaling happen inside cross-validation?**
Otherwise the average and spread are calculated with the test rows too. That's leakage, and the score gets too good.

**5. Your model has a high error on train and on validation. Would you collect more data?**
Not first. That's underfitting. I'd look at better features, a more flexible model or less regularisation, and check if the labels are noisy.

## Predict the output

```python
def folds(n, k):
    return [list(range(i, n, k)) for i in range(k)]

print(folds(7, 3))

table = {1: 10, 2: 20}                  # a "model" that learned by heart
guess = lambda x: table.get(x, 0)
print(sum(abs(guess(x) - 10 * x) for x in (1, 2)), sum(abs(guess(x) - 10 * x) for x in (3, 4)))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[[0, 3, 6], [1, 4], [2, 5]]
0 70
```

Seven rows don't divide evenly, so one fold has three. The table has no error at all on what it knows, and it has no idea about 3 and 4: 30 + 40.
