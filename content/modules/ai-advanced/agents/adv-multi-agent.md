# Multi-agent systems: when to delegate, and when not to

## 5-minute revision card

**Key rules**

- Start with **one** agent. Split only for a reason you can name: too much context, independent work, or different rights.
- Reading can be split well. **Writing** should stay with one agent, or two of them make decisions that don't fit together.
- A helper knows only what's in its **brief**: the goal, what's already known, the limits, the form of the answer.
- A helper returns a **short result with sources**, not its whole history.
- Limits count for the whole team, not for each member.

**3 gotchas**

- "Look into the brakes." Three helpers do the same search, and nobody does the rest.
- One helper fails, and the report doesn't mention it. A gap that nobody sees is worse than an error.
- Roles such as "CEO agent" and "tester agent" that only pass messages on. Each handover costs tokens and loses details.

**3 interview one-liners**

- *Why several agents?* Separate contexts and parallel work. Not because more agents are smarter.
- *What does it cost?* Often several times the tokens of one agent. So the task must be worth it.
- *What's the biggest risk?* Lost information at each handover.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

**Calling a craftsman by phone.** They can't see your kitchen. If you say "the tap is broken", they bring the wrong parts. If you say "kitchen, cold water, it drips from the handle, the model is K-20, I need it by Friday, please tell me the price first", it works. Somebody who has seen the kitchen for an hour forgets how little the other person knows. That's exactly what happens when an agent writes a task for another one.

## Do you need it?

| Situation | Better |
|---|---|
| fixed steps, one after the other | a workflow in code |
| one task that fits into the context | one agent |
| 12 suppliers to look up, each on its own | one lead, several helpers in parallel |
| a side task with a lot of raw text ("find the error in this log") | one helper that returns three lines |
| reading web pages and sending mail | two agents with different rights |
| writing one text or one program together | one agent, or strictly separate parts |

In the last row, two writers make small decisions that the other doesn't know: other names, another tone, two solutions for one problem. Repairing that costs more than you saved.

## The brief

Five lines, and a check in code that none is missing:

```python
# team.py: a lead writes briefs, helpers work alone, and the lead sees results and gaps.
FIELDS = ("goal", "known", "limits", "answer_form")


def missing(brief):
    return [f for f in FIELDS if not brief.get(f)]


def run_team(briefs, helper, token_budget):
    """Each helper sees its own brief and nothing else. One failure doesn't sink the rest."""
    done, failed, skipped, spent = {}, {}, [], 0
    for name, brief in briefs.items():
        gaps = missing(brief)
        if gaps:
            failed[name] = f"brief without {', '.join(gaps)}"
            continue
        if spent >= token_budget:
            skipped.append(name)
            continue
        try:
            result = helper(dict(brief))
        except Exception as err:                       # a broken helper is a result too
            failed[name] = f"{type(err).__name__}: {err}"
            continue
        spent += result["tokens"]
        done[name] = result["text"]
    return {"done": done, "failed": failed, "skipped": skipped, "spent": spent}


def brief(supplier):
    return {"goal": f"Find the delivery time of {supplier} for brake LB-300.",
            "known": "We need 20 pieces. LB-200 was recalled, don't suggest it.",
            "limits": "At most 5 searches. Don't contact anybody.",
            "answer_form": "One line: days, price, source. 'not found' is a good answer."}


def fake_helper(task):
    if "Nord" in task["goal"]:
        raise TimeoutError("website doesn't answer")
    return {"text": "4 days, 18 euros [price list]", "tokens": 900}


briefs = {s: brief(s) for s in ("Sued", "Nord", "West", "Ost")}
briefs["Mitte"] = {"goal": "Look into Mitte."}
report = run_team(briefs, fake_helper, token_budget=1500)
for key, value in report.items():
    print(key, value)
```

```text
done {'Sued': '4 days, 18 euros [price list]', 'West': '4 days, 18 euros [price list]'}
failed {'Nord': "TimeoutError: website doesn't answer", 'Mitte': 'brief without known, limits, answer_form'}
skipped ['Ost']
spent 1800
```

- **`dict(brief)`** gives the helper a copy. It can't change the lead's plan by accident.
- **`failed` and `skipped` go into the final answer**: "I have no data for Nord, Ost and Mitte." Without them, the lead writes "all suppliers deliver in 4 days".
- **"'not found' is a good answer"** is worth its tokens. A helper that believes it has to deliver will deliver something.
- The budget is checked before each helper starts, so the total can go a little over. In a real app you run helpers in parallel, for example with `asyncio.TaskGroup` and a semaphore from module B. Then reserve the budget before the start.

## Putting the results together

Two helpers will contradict each other one day. Don't let the lead choose silently. Rules that work:

- Each claim comes with its source, so the lead can look at it.
- If they differ, a newer or more official source wins, by a rule you wrote down.
- If the rule doesn't decide, **show both**. "Price list: 18 euros. Website: 21 euros."

You'll write this in the assignment.

## Is it worth it?

Compare with one agent, on the same tasks: the share that's solved, the tokens and the time. Typical results of an honest comparison: better for broad research with many separate parts, the same or worse for everything where each step depends on the last. If you can't show the gain, take one agent. It's easier to understand at 3 in the morning.

## Common mistakes

- Several agents because the diagram looks good.
- Helpers that may start helpers. Without a limit for the depth, that explodes.
- Passing on the whole chat "for the context". Then you have the old problem again, five times.
- Testing each helper alone and never the team.

## Interview questions

**1. When would you use several agents?**
When parts are independent and need a lot of reading, or when different parts need different rights. Otherwise one agent, or a workflow.

**2. What belongs in the task for a sub-agent?**
The goal, what's already known, the limits, and the form of the answer. I imagine somebody who has never seen the conversation.

**3. Why shouldn't two agents write the same document?**
Each makes small decisions that the other can't see. They only fit together if one agent has the last word, or if the parts are strictly separate.

**4. What do you do if a helper fails?**
Keep the other results, report the gap, and try again only if it was a temporary error and there's budget left.

**5. How do you look for errors in such a system?**
One trace id for the whole run, with the brief, the result and the costs of each helper. I read the briefs first. Most errors start there.

## Predict the output

```python
detail_kept = 0.9
for handovers in (1, 3, 5):
    print(handovers, round(detail_kept ** handovers, 2))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 0.9
3 0.73
5 0.59
```

If each handover keeps 90% of the details (an assumption, only to see the effect), then after five of them more than a third is gone. That's why flat teams work better: one lead, one level of helpers.
