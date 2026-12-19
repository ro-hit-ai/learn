# Your first scikit-learn model

## 5-minute revision card

**Key rules**

- Every scikit-learn model works the same way: `fit(X, y)`, `predict(X)`, `score(X, y)`.
- **Linear regression** predicts a number: a start value plus a weight for each feature.
- **Logistic regression** predicts a **chance** from 0 to 1. Despite its name it's for classification.
- Put preparation and model in one **pipeline**. Then the preparation learns from the train part only.
- `predict_proba` gives the chance. **You** choose the limit where a chance becomes a yes.

**3 gotchas**

- `fit_transform` on all data before the split. The scaler has then seen the test set.
- Comparing the weights of features with different scales. A weight per euro and a weight per day can't be compared.
- `X` needs two dimensions, also for one row: `model.predict([[25, 1, 0]])`.

**3 interview one-liners**

- *Why a pipeline?* One object that does the same steps in training and in production, without leakage in cross-validation.
- *Linear or logistic regression?* Linear for a number, logistic for the chance of a class.
- *What does scaling do?* It brings features to a similar size, which matters for models that use distances, regularisation or gradient descent.

---

**Track:** AI Engineer · **Light ML foundations (stretch)**. Optional, and it runs on an ordinary laptop.

## Mental model

An **estimate on the back of an envelope**. "A normal day has 20 hires. Each degree adds 3. A weekend adds 25. Rain takes away 30." That's linear regression. The only clever part is that the computer finds the four numbers by looking at
past days.

## scikit-learn in two minutes

scikit-learn is the standard library for classic machine learning in Python. It runs on an ordinary processor. There's no graphics card and no account.

- `X` is a table (a NumPy array or a pandas DataFrame): one row per example, one column per feature.
- `y` is a list with one answer for each row.
- What a model has learned ends with an underscore: `coef_`, `intercept_`.

**You don't have to install it.** The practice runs in your browser. The first time, it downloads scikit-learn and SciPy (about 21 MB). If you want it on your computer, `pip install scikit-learn` is a download of about 47 MB, and about 200 MB on the disk.

## Linear regression: predict a number

```python
# hires.py
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

# One row for each day: temperature, weekend (0/1), rain (0/1). The target is the number of hires.
rng = np.random.default_rng(0)
n = 300
X = np.column_stack([rng.uniform(0, 30, n), rng.integers(0, 2, n), rng.integers(0, 2, n)])
y = 20 + 3 * X[:, 0] + 25 * X[:, 1] - 30 * X[:, 2] + rng.normal(0, 8, n)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0)
model = LinearRegression().fit(X_train, y_train)

print("start:", model.intercept_.round(1), " per feature:", model.coef_.round(1))
print("model error:   ", round(mean_absolute_error(y_test, model.predict(X_test)), 1), "hires")
print("baseline error:", round(mean_absolute_error(y_test, np.full(len(y_test), y_train.mean())), 1), "hires")
print("warm, dry Saturday:", round(model.predict([[25, 1, 0]])[0]))
```

```text
start: 18.5  per feature: [  3.   24.8 -28.8]
model error:    5.5 hires
baseline error: 26.9 hires
warm, dry Saturday: 120
```

The data was made with the rule 20 + 3 × temperature + 25 (weekend) − 30 (rain), plus some noise. The model found 18.5, 3, 24.8 and −28.8. **It found our rule from examples.** With real data you don't know the rule, and that's the reason to do it.

- **`train_test_split`** shuffles and cuts. `random_state=0` makes it repeatable.
- **Mean absolute error** is easy to say: "on average we're wrong by 5.5 hires". Always guessing the average is wrong by 27.
- **The noise** we added can't be predicted, so an error of about 6 is the best anybody could do here. Real data has such a floor too. Nobody tells you where it is.

How are the numbers chosen? The model takes the ones that make the **squared** errors on the train rows as small as possible. Squares punish one big mistake more than several small ones, so a single wrong row (9,999 hires) can pull the whole line away.

Be careful with the word "because". The weight says that rainy days **come with** 29 fewer hires, if the other features are equal. It doesn't prove a cause.

## Logistic regression: predict a chance

Now the answer is yes or no. Logistic regression adds up the weighted features in the same way, and then presses the sum through an S-shaped curve, the **sigmoid**, so it ends between 0 and 1:

```text
sum -4 -> 2%     sum 0 -> 50%     sum 2 -> 88%     sum 4 -> 98%
```

```python
# cancellations.py
import numpy as np
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# One row for each booking: days ahead, price in euros, kind of bike. Did the customer cancel (1) or not (0)?
rng = np.random.default_rng(1)
n = 600
ahead, price = rng.integers(0, 30, n), rng.uniform(5, 80, n)
kind = rng.choice(["city", "electric", "cargo"], n)
score = -3 + 0.15 * ahead + 0.02 * price + 1.0 * (kind == "cargo")
y = (rng.random(n) < 1 / (1 + np.exp(-score))).astype(int)
X = np.column_stack([ahead.astype(object), price.astype(object), kind.astype(object)])

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)
prepare = ColumnTransformer([
    ("numbers", StandardScaler(), [0, 1]),                              # same scale for days and euros
    ("kinds", OneHotEncoder(handle_unknown="ignore"), [2]),             # one 0/1 column for each kind
])
model = make_pipeline(prepare, LogisticRegression()).fit(X_train, y_train)
baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)

print("model:   ", round(model.score(X_test, y_test), 2))
print("baseline:", round(baseline.score(X_test, y_test), 2))
for booking in ([28, 60, "cargo"], [1, 10, "city"], [10, 30, "tandem"]):
    chance = model.predict_proba(np.array([booking], dtype=object))[0, 1]
    print(booking, f"cancels with {chance:.0%}")
```

```text
model:    0.77
baseline: 0.57
[28, 60, 'cargo'] cancels with 96%
[1, 10, 'city'] cancels with 7%
[10, 30, 'tandem'] cancels with 38%
```

### What the pipeline does

1. **`ColumnTransformer`** sends each column to the right preparation.
2. **`StandardScaler`** turns "28 days" into "how far from the average, in standard deviations". Now days and euros have a similar size.
3. **`OneHotEncoder`** turns words into 0/1 columns: `city`, `electric`, `cargo`. Don't write 1, 2, 3 for them. That would say that cargo is three times city.
4. **`LogisticRegression`** learns from the prepared numbers.

`fit` runs all of it on the train rows. `predict` uses the **same** averages and the same columns on new rows. If you did these steps by hand, one day production would prepare the data a little differently from training. That bug is common and silent.

`handle_unknown="ignore"` is for the day the shop buys a tandem. All three columns are then 0, and the model still answers. Is 38% right? It can't know. Log such cases.

### From a chance to a decision

`predict` says yes from 50% on. But 50% isn't a law. If a wrong warning costs a friendly phone call and a missed cancellation costs 80 euros, you call from 20% on. The next lesson is about choosing that limit.

Are the chances honest? Of all bookings with "70%", about 70% should really be cancelled. This is called **calibration**. Logistic regression is usually good at it. Many other models aren't, so check before you put a percentage on a screen.

## Reading the weights

After scaling, a bigger weight means more influence, and the sign tells the direction. You can show them to the shop and ask: does this make sense? A weight that surprises the expert is either a discovery or a leak. Usually it's a leak.

When two features say nearly the same (days ahead, weeks ahead), they share the weight in a random way. Then single weights mean little, also when the predictions are fine.

## Other models to know by name

| Model | Idea | Good when |
|---|---|---|
| decision tree | a chain of yes/no questions | you have to explain each decision |
| random forest | hundreds of different trees vote | a strong result without much tuning |
| gradient boosting | each new tree repairs the mistakes of the ones before | tables with many rows; often the best choice there |
| k-nearest neighbours | similar examples vote | small data, search |

They all have `fit` and `predict`. So begin with the linear or logistic model, and change that one line if you need more.

## Using a model in an app

Save the **whole pipeline** (`joblib.dump(model, "model.joblib")`) and load it when the app starts. Two warnings:

- Loading such a file **runs code** that's inside it. Only load files you made yourself.
- Write down the version of scikit-learn. A file from one version may not work in another.

## Common mistakes

- Text in a column and no encoder: `could not convert string to float`.
- Using `LinearRegression` for yes/no. It happily predicts 1.4 and −0.2.
- Judging by the score on the train rows.
- No `stratify=y` with a rare class. By bad luck the test part has none of it.

## Interview questions

**1. What's the difference between linear and logistic regression?**
Both add up weighted features. Linear returns that number. Logistic puts it through a sigmoid, so it's the chance of a class, and it's trained with log loss.

**2. Why put preprocessing into the pipeline?**
The scaler and the encoder then learn only from training rows, also inside cross-validation, and production uses exactly the same steps.

**3. How do you handle a column with categories?**
One-hot encoding for a few categories, with a plan for unknown ones. With thousands of categories I'd group the rare ones or use a model that handles categories itself.

**4. A colleague says a feature isn't important because its weight is small. What do you ask?**
Were the features scaled? And is there another feature that says nearly the same? Without that, the size of a weight says little.

**5. What do you deliver: the class or the chance?**
The chance. The limit depends on what mistakes cost, and that can change without training again.

## Predict the output

```python
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

start, per_day = -2.0, 0.1
for days in (0, 20, 40):
    chance = sigmoid(start + per_day * days)
    print(days, round(chance, 2), chance >= 0.5)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 0.12 False
20 0.5 True
40 0.88 True
```

At 20 days the sum is exactly 0, so the chance is 50%. The curve is symmetric: 2 above zero gives 88%, 2 below gives 12%.
