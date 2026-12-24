# Tests as a safety net: can they notice a mistake?

## 5-minute revision card

**Key rules**

- A test is good if it **fails when the code is wrong**. So try that out.
- Make a small mistake on purpose (a *mutant*). If all tests stay green, there's a hole in the net.
- Before you let anybody change old code, record what it does today: **characterization tests**.
- Test what the function promises, not how it does it. Otherwise each improvement breaks the tests.
- Coverage shows which lines ran. It doesn't show whether anybody looked at the result.

**3 gotchas**

- `assert result` is happy with nearly everything, also with a wrong list.
- The expected value was copied from the output of the code. Then the test only says: "It does what it does."
- Only friendly examples: 10, 100, "Anna".

**3 interview one-liners**

- *How do you know your tests are good?* I change `<` to `<=` and see if one fails.
- *100% coverage, are we done?* Every line has run. That says nothing about the result.
- *Old code without tests?* First I write down its behaviour as tests, then I change it.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

## Mental model

A **smoke alarm**. It's on the ceiling and the light is green. Does it work? You only know when you hold a match under it. Most people test the alarm by looking at the light. In code, the match is a small mistake that you make on purpose. If it stays quiet, you have a problem, and it's good that you found out today.

## Why this matters more now

When an agent writes the code, the tests are the place where **you** say what you want. They're read by a machine that tries again until they're green. If there's a hole in them, it will sooner or later go through that hole, without any bad intention. "All tests pass" is only as good as the tests.

## Worked example: hold the match under it

A delivery costs 5 euros. From 50 euros on it's free. An empty order is an error.

```python
def shipping(total):
    if total <= 0:
        raise ValueError("empty order")
    return 0 if total >= 50 else 5


def weak_check(fn):
    assert fn(100) == 0
    assert fn(10) == 5


def strong_check(fn):
    assert fn(50) == 0 and fn(49.99) == 5
    for bad in (0, -1):
        try:
            fn(bad)
        except ValueError:
            continue
        raise AssertionError(f"{bad} was accepted")


MUTANTS = {
    "> in place of >=": lambda t: 0 if t > 50 else 5,
    "no check for empty": lambda t: 0 if t >= 50 else 5,
    "always 5": lambda t: 5,
}


def survivors(check):
    check(shipping)                         # the right code has to pass
    alive = []
    for name, mutant in MUTANTS.items():
        try:
            check(mutant)
            alive.append(name)
        except AssertionError:
            pass
    return alive


print("weak:  ", survivors(weak_check))
print("strong:", survivors(strong_check))
```

```text
weak:   ['> in place of >=', 'no check for empty']
strong: []
```

- `weak_check` runs every line except the one with the error, and it looks reasonable. Two of three mistakes get through.
- **The value exactly at the limit** finds the most. For each limit in your code: one value on it, one just beside it.
- First the right code has to pass. A check that rejects everything also "catches" every mutant.

There are tools that make such mistakes automatically, `mutmut` for Python, for example. You don't need them to begin with. Two mistakes by hand in each important function show you most of it.

## Old code: first the photo, then the renovation

You're supposed to tidy up a function that nobody understands. There are no tests.

1. Call it with many inputs, also strange ones, and write down **what it returns today**.
2. Make tests out of that, also for results that look wrong.
3. Now tidy up, or let an agent do it. If a test turns red, the behaviour has changed.
4. Decide about the strange cases separately, with somebody who knows. Somebody may rely on them.

These tests say "it's as before", not "it's right". Write that in their name: `test_as_before_empty_name`.

## Which tests for AI features?

| Part | Kind of test |
|---|---|
| your code around the model | ordinary tests with a fake model, on every push |
| rules (format, sources, limits) | tests in code, on every answer |
| the quality of the answers | a golden set, with a rate and not with "always right" |

For the third kind there are mutants too: put a wrong answer into the golden set on purpose. Does your judge notice it?

## Common mistakes

- Letting the agent write code and tests in one go, and then reading only the code.
- Tests that check private details: "the function `_helper` was called twice".
- Removing a red test because it's "flaky". First find out why.
- Trying to kill every mutant. Some change nothing that anybody could notice.

## Interview questions

**1. What's a mutation test?**
A tool makes small mistakes in the code and runs the tests. Every mistake that isn't noticed shows a place where the tests look at too little.

**2. What do you test first when time is short?**
Where a mistake is expensive: money, rights, deleting. There, the limits first. Then the normal case.

**3. How do you use tests together with a coding agent?**
I write the test, or at least the examples. The agent may run it as often as it likes and may not change it. In the review I look at whether the code only fits the examples.

**4. What does "only fits the examples" mean?**
It has `if total == 50: return 0`. The test is green and the function useless. A second example, or random values with a rule that always holds, find this.

**5. Coverage is at 60%. Do you demand 90?**
I look at **which** 40% are missing. If it's the billing, I'm worried. If it's the text of help pages, I'm not.

## Predict the output

```python
def is_adult(age):
    return age > 18


tests = [(30, True), (5, False)]
print(all(is_adult(age) == want for age, want in tests))
tests.append((18, True))
print([age for age, want in tests if is_adult(age) != want])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
True
[18]
```

The first two examples are far from the limit, so everything looks fine. Only 18 itself shows that `>` should be `>=`. One value at the right place is worth more than a hundred in the middle.
