# System design: an LLM gateway

## 5-minute revision card

**Key rules**

- A gateway is **one door** between all your teams and all providers: keys, limits, routing, logs.
- It must be boring and fast: a few milliseconds, and no state that can't be lost.
- Reserve the **worst case** before the call, and correct it afterwards.
- Fall back only for temporary errors, and before the first streamed piece.
- Log numbers for everybody, texts for almost nobody.

**3 gotchas**

- If the gateway is down, every AI feature is down.
- A silent fallback to a weaker model. The quality drops, and nobody knows why.
- Hiding the differences between providers so well that nobody can use the good features.

**3 interview one-liners**

- *Why a gateway?* So that keys, budgets and provider changes are solved once and not in 30 apps.
- *Build or buy?* Try an existing one first. Build if your rules or your scale don't fit.
- *Where are the provider keys?* Only in the gateway, read from a secret store. Teams get keys of their own.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

The **switchboard of a hotel**. Guests press 9, and don't need to know which phone company is used today. The hotel knows who called, what it cost, and that room 12 may not call abroad. If one company has a problem, the switchboard uses another. But if the switchboard itself burns, no phone works. So it's small and simple, and there are two.

## Worked example: "30 teams use LLMs. Design one gateway."

### 1. Questions and numbers

How many requests? (2 million a day: 23 per second on average, perhaps 100 in a peak.) How long is one? (5 seconds, often streamed.) So about **500 requests are open at the same time** (100 × 5). Which rules? (Customer data of the EU stays in the EU.) How much extra time is allowed? (Under 20 ms.)

The number 500 tells you something: these connections mostly **wait**. An async server handles that easily. The processor isn't the problem.

### 2. The path of a request

```text
team key -> who? -> allowed model and region? -> limit and budget -> choose the route
   -> call the provider (stream through) -> count the real usage -> settle -> log
```

Each step can say no, and each no has its own status: 401, 403, 429, 503.

### 3. The interface

One format for all providers is the biggest decision. Options:

- **The format of a well-known API.** Every library can use it. Special features get lost.
- **Pass through**: the original format of each provider, only with your key and your counting. All features work. Changing the provider is then the job of the app.

A good answer: pass through by default, plus a simple common format for teams that want to switch easily. Say what you give up.

### 4. Routing

Teams ask for a **task name** such as `fast` or `careful`, and not for a model. The list behind it is a file with reviews and versions. A route must be healthy, big enough, allowed in the region, and affordable. Among these, take the cheapest, or the one in the team's settings.

**Changing a model is a release.** Run the golden questions of the teams first, then move 5% of the traffic, then all.

### 5. Budgets

Two requests at the same moment both see "1 dollar left". So count before the call:

```text
reserve the worst case (tokens in + max_tokens) -> call -> replace it by the real cost
```

The counter is in a fast shared store and changes in one atomic step. If a process dies, its reservation runs out after some minutes.

### 6. When something fails

| Problem | Answer |
|---|---|
| provider gives 429 or 5xx | short retry, then the next route, if nothing was streamed yet |
| provider is slow for minutes | a breaker stops calling it, and tries again now and then |
| the limit store is down | decide **before**: let requests through with a local limit, or stop them? |
| logging is down | keep answering, and buffer. Never lose a request because of a log |
| the gateway is down | several copies in different zones, small releases, a quick way back |

### 7. Logs and privacy

For each request: team, task, model, tokens, cost, time to first token, total time, result, fallback used. Texts only if a team asks for it, in a separate store, with few readers and a date of deletion.

### 8. What first?

Keys, pass through for one provider, counting and a report of cost per team. That already solves the two most common questions: who spends this, and who has our key?

## Common mistakes

- A prompt library, RAG and agents inside the gateway. It should stay thin.
- Retries in the gateway **and** in each app.
- One limit for all. One test script then stops the shop.
- Counting only requests. One with 200,000 tokens isn't the same as one with 200.

## Interview questions

**1. Isn't this a single point of failure?**
Yes, so it has no local state, runs several times, and changes rarely. And there's an emergency plan: the most important apps can call a provider directly with a sealed key.

**2. How do you pass a stream through and still count tokens?**
I forward each piece at once and read the usage that the provider sends at the end. If the connection breaks, I estimate from the text so far and mark it.

**3. How do you stop a team from spending everything in one night?**
A budget for each day with a reservation, a limit of tokens per minute, and a message to the owner at 50 and 80 percent.

**4. When do you fall back to another provider?**
For temporary errors, if the route is allowed for this data, and the team agreed. The answer says which model was used, and I watch how often it happens.

**5. How do you change the model behind `fast`?**
Like a release: golden questions, a small share of the traffic, compare cost, time and quality, then everybody. The old version stays one switch away.

## Predict the output

```python
per_day, seconds = 2_000_000, 5
peak = 100
print(round(per_day / 86_400), peak * seconds)

limit, spent = 10, 9
for worst, real in ((2, 1), (1, 0.5), (0.5, 0.5)):
    if spent + worst <= limit:
        spent += real
        print("ok", spent)
    else:
        print("no", spent)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
23 500
no 9
ok 9.5
ok 10.0
```

The first request might cost 2, so it's refused, although in the end it would have cost only 1. That's the price of a limit that really holds.
