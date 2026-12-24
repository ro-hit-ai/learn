# Cloud costs: an alarm isn't a brake

## 5-minute revision card

**Key rules**

- A budget in AWS or Azure normally sends a **message**. It doesn't stop anything.
- The message comes late: the figures are hours old. So the fast brake has to be in **your** code.
- Count the cost per **result** (per answer, per document) and not only per month.
- Every resource gets a label: which project, which environment, who is responsible.
- What runs without being used is the most expensive thing. Look for it once a month.

**3 gotchas**

- An endless loop on Friday evening. By the time the message is read, it's Monday.
- A search service or a GPU "for a short test" that costs money by the hour, day and night.
- Logs with complete prompts. Storing them can cost more than you think, and there's a privacy problem too.

**3 interview one-liners**

- *How do you protect yourself against a huge bill?* Limits in the code per user and per day, quotas at the provider, and budgets with alarms as the last net.
- *What does your app cost?* So much per answer, and that number is in my tests.
- *Where do you save first?* Whatever nobody uses. Then the context, then the model.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

> **No account needed.** The exercises run in your browser. The statements about budgets were checked in the official documentation in December 2026.

## Mental model

A **smoke alarm and a fire extinguisher**. The budget is the alarm: useful and necessary, and it doesn't put anything out. It also hangs in another building, and the sound takes half a day to arrive. The extinguisher has to hang beside the stove: a limit in your code that stops at once, without asking anybody.

## How late is late?

- **AWS** says that budget information is updated up to three times a day, and that you might incur further costs before you get the message.
- **Azure** says that cost data is typically available within 8 to 24 hours, that budgets are evaluated every 24 hours, and that your consumption isn't stopped.

A loop that spends 2 dollars a minute has spent about 2,900 dollars after one day. Then the mail arrives.

You *can* connect actions to a budget, for example taking a right away. Do that as a second net. But it too only acts when the figures are there.

## Three nets

| Net | Acts after | Example |
|---|---|---|
| in your code | milliseconds | at most 0.50 dollars per user and day, 20 in total |
| quota at the provider | minutes | tokens per minute, a monthly limit for the key |
| budget with an alarm | hours | mail at 50%, 80% and 100%, and for the **forecast** |

The first net is something that you've already built in this course: the ledger and the budget of the agent.

## Worked example: an alarm that thinks ahead

"80% used" on the 28th is fine. On the 6th it isn't. So compare with the day of the month.

```python
def forecast(spent, day, days_in_month=30):
    return round(spent / day * days_in_month, 2)


def alarm(spent, day, budget, days_in_month=30):
    if spent >= budget:
        return "over budget"
    if forecast(spent, day, days_in_month) > budget * 1.1:
        return f"forecast {forecast(spent, day, days_in_month)}"
    return "ok"


for spent, day in [(80, 28), (80, 6), (101, 30), (5, 1)]:
    print(day, spent, "->", alarm(spent, day, budget=100))
```

```text
28 80 -> ok
6 80 -> forecast 400.0
30 101 -> over budget
1 5 -> forecast 150.0
```

The last line shows the weakness: after one day, a forecast is worth little. A test on the first day of the month raises an alarm. So begin with the forecast after a few days, and until then use a fixed limit per day.

## Who does it belong to?

A bill with the line "computing: 412 dollars" helps nobody. Give every resource the same three labels (*tags*) from the beginning:

```text
project = research-desk     env = test     owner = your-name-or-team
```

Then you can ask: what does `test` cost? Which resources have no label? The second list is the most interesting one. Things that nobody owns are there.

For model calls, tags on resources usually aren't enough, since many functions share one access. There **your** log helps: feature, user group, model, tokens, cost, for each call.

## Cost per result

| | March | April |
|---|---|---|
| bill | 300 | 420 |
| answers | 10,000 | 21,000 |
| **per answer** | **3.0 cents** | **2.0 cents** |

The bill has gone up, and April was better. If you show only the first line, somebody will demand that you save.

## Where the money goes in AI apps

1. **Services that are always on:** databases, search services, GPUs, test systems over the weekend. Turn off or make smaller.
2. **Too much context:** eight passages where three are enough.
3. **The big model for small tasks.**
4. **Repeats:** missing caching, retries on three levels.
5. **Logs and data transfer.** Small to begin with, and they only grow.

Look at the bill first, and then save. Otherwise you spend a week on item 3, and item 1 costs ten times as much.

## Before you try something in a real account

- Create a budget with an alarm **first**, then the first resource.
- Use the smallest size, and put everything into one group that you can delete as a whole.
- Write an entry in your calendar for this evening: "Delete the test."
- The next day, look at the bill to see whether everything has gone.

Free offers have limits and an end date. Read what happens after that.

## Common mistakes

- "We have a budget, so nothing can happen."
- An alarm that goes to an address nobody reads.
- Saving on evaluation. It's usually a small part, and it prevents the expensive mistakes.
- Estimating without measuring: "tokens are cheap." Times 50,000 users?

## Interview questions

**1. The bill doubled overnight. How do you proceed?**
Is it still going on? If so, stop it first. Then by service, by label and by hour: what grew? Does it fit a release or the number of users? Then the cause, and a limit that would have stopped it.

**2. How do you estimate the cost of a new feature?**
Calls per user and day times tokens times price, for a typical and for a heavy user. Then what's always on. I measure 50 real cases, because estimates of tokens are usually too low.

**3. What does a limit per user look like, technically?**
Before the call I reserve the worst case, and afterwards I book the real value. In one step in the database, so that ten requests at the same time don't slip through together.

**4. What does a user see when the limit is reached?**
A clear sentence: what has been reached, when it goes on, and what still works. Not an error 500.

**5. When does your own server with a model pay off?**
When it's busy nearly all the time. I calculate with real use and not with full load, and add the work for running it.

## Predict the output

```python
per_minute = 2
print(per_minute * 60 * 24)
bill, answers = [300, 420], [10_000, 21_000]
print([round(b / a * 100, 1) for b, a in zip(bill, answers)])
print(f"{420 / 300 - 1:.0%}", f"{21_000 / 10_000 - 1:.0%}")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
2880
[3.0, 2.0]
40% 110%
```

2 dollars a minute are 2,880 a day. The bill went up by 40% and the number of answers by 110%, so one answer has become cheaper: from 3 cents to 2.
