# Context engineering: decide what the model sees

## 5-minute revision card

**Key rules**

- The context is a **budget**, not a storage room. Everything in it costs money and time, and takes attention from the rest.
- For each piece ask: does the **next** step need it? If not, leave it out, shorten it, or let the model fetch it.
- Order: what never changes first (rules, tools), what changes last (the question). That also keeps the prompt cache alive.
- Long runs need **compaction**: clear old tool results first, then summarise old messages.
- Keep decisions, open questions and ids. Throw away raw output that can be fetched again.

**3 gotchas**

- A tool result without its tool call (or the other way round). Providers refuse such a history.
- A summary of a summary of a summary. After three rounds the customer's order number is gone.
- "The window has a million tokens, so we don't need to choose." It fits, and the answer still gets worse and dearer.

**3 interview one-liners**

- *Prompt or context engineering?* The prompt is how you say it. The context is everything the model gets to see, and that's mostly not the prompt.
- *What do you cut first?* Old tool results. They're the biggest part and the easiest to get again.
- *What must survive compaction?* The goal, decisions, facts with their source, and what's still open.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

A **desk for one task**. The archive in the cellar can be as big as you like, but on the desk lies only what you need now. A good colleague clears the desk between two steps, and leaves a note: "Called the bank. Answer by Friday. Reference 1042." The note is small and has everything that matters. A desk with everything on it isn't thorough. It's a place where you find nothing.

## Where the tokens go

Look at a real agent run before you optimise. Typical shares after twenty steps look like this (an invented example, measure your own):

| Part | Tokens | Needed for the next step? |
|---|---|---|
| rules and tool descriptions | 3,000 | yes, and it's cached |
| the user's messages | 800 | yes |
| tool results, steps 1 to 17 | 41,000 | nearly never |
| tool results, steps 18 to 20 | 7,000 | yes |
| the model's own texts | 4,000 | the decisions, yes |

People polish the 3,000 and ignore the 41,000.

## Four tools, from cheap to expensive

1. **Don't put it in.** Return ten rows and not a thousand. Give the model a list of file names and a tool that opens one.
2. **Clear it later.** Replace an old tool result by a short stub. No model is needed, and nothing is lost that can't be fetched again.
3. **Summarise.** One model call turns forty messages into ten lines. It can lose things, so say what must stay.
4. **Separate it.** Give a side task to another agent with its own empty desk (lesson "Multi-agent systems").

Start at the top. Many apps never need number 3.

## Worked example: clear, then summarise

```python
# context.py: two steps that keep a long agent run small.
def tokens(messages):
    return sum(len(m["content"]) // 4 + 1 for m in messages)      # a rough guess, good enough to decide


def clear_old_results(messages, keep=2):
    """Replace all tool results except the last `keep` by a stub. The history stays valid."""
    places = [i for i, m in enumerate(messages) if m["role"] == "tool"]
    old = set(places[:-keep] if keep else places)
    return [{**m, "content": f"[cleared, {len(m['content'])} characters. Call the tool again if you need it.]"}
            if i in old and len(m["content"]) > 200 else m
            for i, m in enumerate(messages)]


NOTE = ("Summarise this work for a colleague who takes over. Keep: the goal, decisions and why, "
        "names, numbers and ids exactly as written, and what is still open. Leave out raw output.")

history = [{"role": "user", "content": "Find out why order 1042 is late."}]
for n in range(6):
    history.append({"role": "assistant", "content": f"I look at page {n}."})
    history.append({"role": "tool", "content": f"page {n}: " + "log line, " * 400})

smaller = clear_old_results(history)
print(tokens(history), "->", tokens(smaller), "| messages:", len(history), len(smaller))
print(smaller[2]["content"])
```

```text
6057 -> 2109 | messages: 13 13
[cleared, 4008 characters. Call the tool again if you need it.]
```

- **The number of messages stays the same.** Only the content changes, so each tool call still has its result.
- **Short results stay.** A stub that's longer than the original saves nothing.
- **The stub says how to get it back.** Otherwise the model may think the tool returned nothing.
- **`NOTE` lists what must survive.** "Summarise the conversation" gives you a nice story without the order number.

## When to do it

Not at each step. Every change in the middle of the history breaks the prompt cache from that point on, so you'd pay the full price for the rest each time. Wait until a limit is passed (for example 60% of what you allow), then clear a lot at once.

And keep the **original** history in your database. Compaction is for the model. For your logs, and for the day something goes wrong, you want the full story.

Several providers offer clearing and compaction as a setting in their API. The names change, so look in the current docs. You still have to know what must survive, and test it.

## How do you test it?

Take ten long conversations. After compaction, ask questions whose answers are in the old part: "Which order was it? What did we decide about the refund?" Count the right answers with and without compaction. That's your price for the saved tokens, and it's a number and not a feeling.

## Common mistakes

- Cutting the history at a fixed number of messages, right between a tool call and its result.
- The current time or a random id at the top of the prompt. It breaks the cache at each call.
- Fifteen retrieved chunks "to be safe". Two of them contradict each other, and the model picks one.
- Summarising with a tiny model, and never reading what it wrote.

## Interview questions

**1. What's context engineering?**
Choosing for each model call what goes in, in which order and in which form, so that the model has all it needs for the next step and little else.

**2. An agent gets worse after 30 steps. What do you check?**
What's in the context at step 30. Often it's old tool results, contradicting facts and a goal that's 60,000 tokens away. I clear old results, repeat the goal and open points near the end, and compare on test cases.

**3. Why not just use a model with a larger window?**
It moves the wall, and the costs grow with each step, because the whole history is sent each time. Quality also tends to fall when much of the context isn't relevant.

**4. What are the risks of summarising?**
Losing exact values, turning guesses into facts, and carrying an injected instruction into the summary as if it were ours. So I keep ids literally, mark sources, and keep the original.

**5. Fetch in advance or on demand?**
In advance what nearly every request needs. On demand what only some need. On demand costs an extra step, in advance costs tokens each time.

## Predict the output

```python
messages = ["user", "assistant+call", "tool", "assistant+call", "tool", "user"]
keep = 2
cut = len(messages) - keep
print(messages[cut:])
while messages[cut] == "tool":
    cut -= 1
print(messages[cut:])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['tool', 'user']
['assistant+call', 'tool', 'user']
```

A plain cut would start with a tool result that has no call. Moving the cut back by one keeps the pair together. You'll need this in the assignment.
