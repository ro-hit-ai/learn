# pandas: load, clean, group and join tables

## 5-minute revision card

**Key rules**

- A `DataFrame` is a table: named columns, each a `Series` with one type. `df["col"]` is a column.
- Filter rows with a mask: `df[df["tokens"] > 1000]`. Combine with `&` / `|` and brackets.
- New columns are computed for the whole column at once: `df["cost"] = df["tokens"] * 0.002`.
- `df.groupby("model").agg(calls=("id", "count"), cost=("cost", "sum"))` is SQL's `GROUP BY`.
- `df.merge(other, on="model", how="left")` is SQL's `LEFT JOIN`.

**3 gotchas**

- Most methods **return a new DataFrame**. `df.dropna()` alone changes nothing; write `df = df.dropna()`.
- Missing values are `NaN`, which makes an int column float. Sums and means skip `NaN` by default.
- Selecting with `df[mask]["col"] = x` can silently fail to change `df`. Use `df.loc[mask, "col"] = x`.

**3 interview one-liners**

- *When pandas and when SQL?* SQL where the data lives and is large; pandas for analysis of what fits in memory.
- *How do you avoid slow pandas code?* Vectorised column operations instead of `apply` or row loops.
- *How do you handle missing data?* Find it with `isna()`, then drop, fill or flag it, depending on what it means.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

pandas is **a spreadsheet you control with code**. Each column is a NumPy array with a name; the row labels are
the **index**. Everything you'd do with the mouse (filter, sort, add a formula column, pivot) is one line, and
because it's code you can re-run it on next week's data.

AI engineers use it all the time for the unglamorous, important work: usage and cost reports, cleaning datasets,
and comparing evaluation results between prompts or models.

## Coming from JavaScript and SQL

| You know | pandas |
|---|---|
| an array of objects | `pd.DataFrame(records)` |
| `rows.filter(r => r.ok)` / `WHERE ok` | `df[df["ok"]]` |
| `SELECT a, b` | `df[["a", "b"]]` |
| `ORDER BY cost DESC` | `df.sort_values("cost", ascending=False)` |
| `GROUP BY model` | `df.groupby("model")` |
| `LEFT JOIN prices USING (model)` | `df.merge(prices, on="model", how="left")` |

## Load and look

```python
import io

import pandas as pd

csv = io.StringIO('''request_id,model,input_tokens,output_tokens,latency_ms,status
r1,small,1200,300,410,ok
r2,large,800,600,1900,ok
r3,small,,250,380,ok
r4,large,1500,0,30000,timeout
r5,small,900,200,350,ok
''')
df = pd.read_csv(csv)               # a file path works the same: pd.read_csv("usage.csv")
print(df.shape)
print(df.head(3))
print(df.dtypes)
print(df.describe())
```

`r3` has no input tokens, so that column is read as floats with a `NaN`. `describe()` gives counts, means and
quartiles for the number columns in one call.

## Select, filter, add columns

```python
ok = df[df["status"] == "ok"]
print(ok[["request_id", "model", "latency_ms"]])
print(df[(df["model"] == "small") & (df["latency_ms"] < 400)])

df["total_tokens"] = df["input_tokens"].fillna(0) + df["output_tokens"]
df["slow"] = df["latency_ms"] > 1000
df.loc[df["status"] == "timeout", "output_tokens"] = 0       # change matching rows in place
print(df.sort_values("total_tokens", ascending=False).head(2))
```

## Missing values and types

```python
print(df.isna().sum())                         # missing values per column
clean = df.dropna(subset=["input_tokens"])      # drop rows missing this column
filled = df.fillna({"input_tokens": df["input_tokens"].median()})
df["input_tokens"] = df["input_tokens"].astype("Int64")   # integers that allow missing values
print(df["input_tokens"])
```

Which one is right depends on the meaning: a missing token count might be a logging bug (flag it), not a zero.

## Group and join

```python
prices = pd.DataFrame({"model": ["small", "large"],
                       "in_per_m": [0.5, 3.0],               # dollars per million input tokens
                       "out_per_m": [1.5, 15.0]})

usage = df.merge(prices, on="model", how="left")
usage["cost"] = (usage["input_tokens"].fillna(0) * usage["in_per_m"]
                 + usage["output_tokens"] * usage["out_per_m"]) / 1_000_000

report = (usage.groupby("model")
               .agg(calls=("request_id", "count"),
                    cost=("cost", "sum"),
                    p50_ms=("latency_ms", "median"),
                    errors=("status", lambda s: (s != "ok").sum()))
               .sort_values("cost", ascending=False))
print(report)
```

Named aggregation (`name=(column, function)`) gives clean column names. `how="left"` keeps every usage row even
if a model has no price yet; you'd then see `NaN` cost, which is a useful warning.

## Worked example: compare two prompt versions

```python
import pandas as pd

results = pd.DataFrame([
    {"question": "q1", "prompt": "v1", "correct": True,  "latency_ms": 820},
    {"question": "q1", "prompt": "v2", "correct": True,  "latency_ms": 640},
    {"question": "q2", "prompt": "v1", "correct": False, "latency_ms": 900},
    {"question": "q2", "prompt": "v2", "correct": True,  "latency_ms": 700},
    {"question": "q3", "prompt": "v1", "correct": True,  "latency_ms": 760},
    {"question": "q3", "prompt": "v2", "correct": False, "latency_ms": 680},
])

summary = results.groupby("prompt").agg(accuracy=("correct", "mean"), p50_ms=("latency_ms", "median"))
print(summary)

wide = results.pivot(index="question", columns="prompt", values="correct")
print(wide[wide["v1"] != wide["v2"]])          # the questions where the prompts disagree
```

`mean()` of a True/False column is the fraction of `True`s, which is accuracy. The pivot puts the two versions
side by side, so the rows that changed stand out. Reading those rows (not just the totals) is how you learn why a
prompt got better or worse. You'll do this in the evaluation module.

## Common mistakes

- Calling a method and forgetting to assign the result.
- `for _, row in df.iterrows():` for calculations a column expression could do.
- `df[df.a > 1 and df.b < 2]`: use `&` and brackets around each condition.
- Filling every `NaN` with 0 without asking what the gap means.
- Merging on a key with duplicates on both sides and getting many more rows than expected. Check `len()` after a merge.

## Interview questions

**1. What is a DataFrame?**
A table of named columns, each a typed array (`Series`), sharing a row index; operations work on whole columns at once.

**2. How do `loc` and `iloc` differ?**
`loc` selects by labels (index labels, column names, boolean masks); `iloc` selects by integer position.

**3. How would you compute cost per model from a request log?**
Merge the log with a price table on the model, compute a cost column from tokens and prices, then `groupby("model")["cost"].sum()`.

**4. What are the options for missing values?**
Drop the rows, fill with a value (0, the median, the previous value), or keep them and flag them; the right choice depends on why they're missing.

**5. Why is `apply` with a Python function often slow?**
It calls Python once per row, losing the speed of vectorised column operations implemented in compiled code.

## Predict the output

```python
import pandas as pd

df = pd.DataFrame({"model": ["a", "b", "a", "b", "a"], "tokens": [100, 250, 50, None, 300]})
print(len(df), df["tokens"].isna().sum())
print(df.groupby("model")["tokens"].sum().to_dict())
print(df["tokens"].mean())
print(df.dropna()["model"].value_counts().to_dict())
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
5 1
{'a': 450.0, 'b': 250.0}
175.0
{'a': 3, 'b': 1}
```

`None` becomes `NaN`, which turns the column into floats (hence `450.0`). Sums and means skip `NaN`, so the mean is
700 / 4 = 175.0, not 700 / 5. After `dropna()` only one `b` row is left.
