# Matching people, and a "no" that stays private

## 5-minute revision card

**Key rules**

- First the **hard rules**, both ways: age, distance, dealbreakers. Only then a score.
- The score is the **same for both** people. Otherwise it gives something away.
- Few shared questions mean **less certainty**, so the score is lowered.
- Tell people about a **mutual yes** only. A no, or a yes without an answer, looks the same: nothing.
- Two pages, one shared state: a **version number**, and a fixed rule for a tie.

**3 gotchas**

- "They haven't answered yet" on one screen and nothing on the other. The difference is the answer.
- An exact score. Change one answer of your own, and you can work out theirs.
- "This person blocked you" as an error message.

**3 interview one-liners**

- *Why the geometric mean?* It's only high when both sides are high. 100 % and 0 % give 0, not 50.
- *What is a side channel?* Something that isn't the answer but gives it away: a message, a number, a delay.
- *Last write wins, but which one is last?* The higher version. On a tie, a rule that's the same everywhere, for example the higher id.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **discreet friend** who knows both. They only introduce people who'd each want to meet the other. Afterwards they ask each one alone, "Again?" If both say yes, they tell both. If not, they say nothing, and nobody knows why.

## How THREE-DIMENSION does it

PR #48 (24 Dec): `21d6d37` matching and chat, `82113b9` the avatar date. It's a test with friends on one computer. Nothing goes online.

```text
backend/app/dating_matches.py   suits, fit, likes, blocking, messages, "meet again"
frontend/src/dating/date.js     what both pages share on a date. No network inside, so tests can play both sides
```

**1. Who suits whom?** Both have to be what the other asked for. One dealbreaker on either side, and neither is shown to the other.

**2. How well?** Each question has a weight for each person: not at all 0, a little 1, somewhat 10, very 50, dealbreaker 50. Then:

```text
share A = weight of A's questions that B answers well  /  weight of all shared questions
share B = the same the other way round
fit     = sqrt(share A * share B)  -  1 / number of shared questions        in steps of 5 %
```

**3. After the date** each is asked alone whether they'd like to meet again.

## Worked example: the numbers

```python
from math import sqrt
for a, b, n in [(1.0, 1.0, 20), (1.0, 1.0, 3), (1.0, 0.0, 20), (0.9, 0.6, 20)]:
    share = sqrt(a * b) - 1 / n
    print(f"{a:.0%} and {b:.0%}, {n:2} questions: average {(a + b) / 2:.0%}, fit {5 * round(100 * max(0, share) / 5)}")
```

```text
100% and 100%, 20 questions: average 100%, fit 95
100% and 100%,  3 questions: average 100%, fit 65
100% and 0%, 20 questions: average 50%, fit 0
90% and 60%, 20 questions: average 75%, fit 70
```

A perfect result from 3 questions counts for less than one from 20. And someone who's happy with everything can't lift the score of a person who isn't happy with anything.

## Why it works this way: what does the answer give away?

Look at everything the server sends back, and ask what someone could learn from it:

| Situation | What the server says | What it doesn't say |
|---|---|---|
| You like someone who hasn't liked you | `matched: false` | whether they saw you or passed |
| You'd meet again, they wouldn't | `both: false` | whether they said no or haven't answered |
| They blocked you | `404 not_found` | the same as for a deleted profile |
| You change one answer | a score in steps of 5 % | mostly, how they answered that question |

"Mostly" is honest. Steps make guessing harder, not impossible. With enough tries someone could still learn something, so a public service would also have to limit how often answers can change.

There's a second honest note in the project. On a date, your pick in "This or that" travels at once, and the **page** hides it. A person can't see it, but someone who reads the network traffic can. For a game about tea or coffee that's fine. The "meet again" answer is different: it stays on the server.

## Two pages press at the same moment

Both raise the version from 4 to 5. Each gets the other's change. Without a rule for a tie, each page takes the other's version, and they've swapped places. With "the higher id wins" both reach the same result, without asking anyone.

## Common mistakes

- Calculating the score before the hard rules. Then a 95 % person appears who's far too far away.
- Storing the reason for a no "for later". What you don't store can't leak.
- Forgetting to delete on both sides. Ending a match deletes messages **and** the answers after the date.
- Testing privacy only with one user. You need two, and you compare what each can see.

## Interview questions

**1. How would you check that a "no" really stays private?**
Run both cases, "said no" and "hasn't answered", and compare the complete answers for the other person. They have to be identical.

**2. Why not an average?**
One very easy-going person would make everyone look like a good match. The geometric mean needs both.

**3. When is "last write wins" the wrong choice?**
When both changes should survive, for example text by two people. Then you need merging, such as a CRDT. For "which background is shown" the simple rule is enough.

**4. Could a model do the matching?**
It could suggest something. But the hard rules belong in code, and people should be able to ask why. A weighted sum can be explained, a model's score usually can't.
