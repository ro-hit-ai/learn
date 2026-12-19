# What an agent is, and when you need one

## 5-minute revision card

**Key rules**

- **Workflow**: your code decides the steps, and the model fills in some of them. **Agent**: the model decides
  the next step, in a loop, using tools, until the job is done or a limit stops it.
- An agent is four things: a **model**, some **tools**, a **loop** and **stop conditions**.
- Start with the simplest design that works: one call, then a workflow, then an agent.
- Choose an agent when the steps **can't be known in advance** and the result **can be checked**.
- Agents cost more. Every step sends the whole history again, and small error rates multiply.

**3 gotchas**

- Calling everything with a tool an "agent". One tool call in a fixed script is a workflow, and that's fine.
- Building an agent for a job with five known steps. A workflow is cheaper, faster and easier to test.
- Letting an agent act where nobody can tell whether it did the right thing.

**3 interview one-liners**

- *Workflow or agent?* Who picks the next step: your code (workflow) or the model (agent).
- *Why are agents expensive?* Each step re-sends the growing history, so total tokens grow much faster than the number of steps.
- *When is an agent worth it?* Open-ended steps, checkable results, and a mistake you can undo.

---

**Track:** AI Engineer · **Agents**.

## Mental model

A **recipe** against a **cook**. A workflow is a recipe: step 1, step 2, step 3, the same every time. An agent is
a cook: you say "make dinner with what's in the fridge", and they look, decide, taste and adjust. You'd never
hire a cook to boil an egg. You also wouldn't write a recipe for "whatever is in the fridge". And you'd still set
rules for the cook: a budget, a time limit, and don't burn down the kitchen.

## The ladder: climb only when you must

| Design | Who picks the steps | Good for | Example |
|---|---|---|---|
| One call | nobody, there's one step | classify, extract, rewrite | "Is this email a refund request?" |
| One call with context | your code | answers from known material | RAG (module D) |
| Workflow | your code | several known steps | extract questions, answer them, polish the email |
| Agent | the model | steps that depend on what it finds | "Find out why this order is late and fix it" |

Each rung adds cost, delay and new ways to fail. Many products that sell "agents" are workflows inside, and
that's a good engineering choice.

## Two sums to do before you build an agent

**1. Errors multiply.** If each step works 95% of the time and every step matters, ten steps in a row work
about 60% of the time:

```python
for steps in (1, 5, 10, 20):
    print(steps, "steps:", round(0.95 ** steps * 100), "%")
```

Real agents can notice a mistake and try again, so it isn't always this bad. But it shows where to put your
effort: fewer steps, more reliable tools, and checks in the middle.

**2. Tokens pile up.** The API is stateless, so every step sends everything again: the question, every tool call
and every result so far. If the first request is 1,000 tokens and each step adds 500:

```python
start, added = 1000, 500
for steps in (1, 5, 10, 20):
    total = sum(start + added * i for i in range(steps))
    print(steps, "steps:", total, "input tokens")
```

Twice the steps is more than three times the tokens here. Prompt caching (module C) makes the repeated part much
cheaper, but short runs and small tool results still win.

## Four questions to ask

1. **Can I write down the steps?** If yes, write a workflow.
2. **Can the result be checked?** Tests pass, the total matches, a person can review it. If not, you won't know when it's wrong.
3. **What does a mistake cost?** Reading is safe. Sending money needs a person to approve it (lesson E9).
4. **Is it worth the price and the wait?** An agent run can take minutes and dozens of calls.

Coding agents are popular for a reason: the steps are unknown, tests check the result, and git undoes mistakes.

## Worked example: the same shop, three designs

A bike-hire shop gets messages from customers.

- **"What are your opening hours?"** One call with the hours in the prompt. No tools.
- **"Please send me an invoice for booking K12."** A workflow: find the booking, fill in the template, send it. The steps never change.
- **"My e-bike broke down near the river, I'm with two kids, what now?"** Maybe an agent: it might look for the
  booking, check which bikes are free, find the nearest partner shop, work out a refund. The next step depends on
  what it finds. The refund itself still waits for a person.

A common shape is a **workflow with one agent inside it**: a router sends easy messages down fixed paths and only
the unusual ones reach the agent.

## Common mistakes

- Starting with an agent framework before trying one good prompt.
- Measuring an agent by its best demo. Run it 20 times on real tasks ("Why evals", module F).
- No limits: no maximum number of steps, no token budget.
- Giving it 40 tools at once. More choices mean more wrong choices.
- Several agents talking to each other when one agent with good tools would do.

## Interview questions

**1. What's the difference between a workflow and an agent?**
In a workflow the code fixes the path and calls the model at chosen points. In an agent the model chooses the
next action in a loop, based on the results so far, until it finishes or hits a limit.

**2. When would you not use an agent?**
When the steps are known, when the answer has to be fast and cheap, when nobody can check the result, or when a
mistake can't be undone.

**3. Why do long agent runs fail more often?**
Each step can go wrong, and later steps build on earlier ones, so the chances multiply. A longer history also
gives the model more to get lost in.

**4. How do you control the cost of an agent?**
Limit steps and tokens, keep tool results short, cache the repeated prefix, use a smaller model for simple
steps, and move the fixed parts into ordinary code.

**5. What are the parts of an agent?**
A model, instructions, tools with clear descriptions, a loop that runs the tools and feeds results back, stop
conditions, and logging so you can see what it did.

## Predict the output

```python
def total(start, added, steps):
    return sum(start + added * i for i in range(steps))

print(total(1000, 500, 4))
print(total(1000, 500, 8) / total(1000, 500, 4))
print(round(0.9 ** 7, 2))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
7000
3.142857142857143
0.48
```

Four calls send 1,000 + 1,500 + 2,000 + 2,500. Doubling the steps more than triples the tokens. And with steps that
work 90% of the time, a run of seven fails more often than it works.
