# How LLMs work: next-token prediction

## 5-minute revision card

**Key rules**

- A large language model (LLM) does one thing: given the tokens so far, it gives a **probability for every possible next token**.
- Text comes out one token at a time. Each new token is added to the input and the model runs again (this is called *autoregressive* generation).
- The model has no memory between requests. Everything it "knows" about your conversation is in the request you send.
- It learned from huge amounts of text (**pre-training**), then was trained to follow instructions and chat (**instruction tuning**, often with human feedback).
- It predicts *plausible* text, not *true* text. Plausible and wrong is called a **hallucination**.

**3 gotchas**

- Treating the model as a database. It doesn't look facts up; it continues text. If you need facts, give them to it in the prompt (that's what RAG does, in module D).
- Expecting it to remember the last request. Your app has to send the history each time.
- Assuming the same prompt always gives the same answer. Sampling (lesson 3) adds randomness on purpose.

**3 interview one-liners**

- *What is an LLM, in one sentence?* A neural network trained to predict the next token of text, used repeatedly to generate whole answers.
- *Why do LLMs hallucinate?* They are trained to produce likely continuations, and a confident-sounding wrong answer can be very likely.
- *Is a model stateful?* No. Each API call is independent; conversation state lives in your app.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Think of the **autocomplete on your phone keyboard**, scaled up enormously. Your phone looks at the last word or
two and suggests the next one. An LLM looks at thousands of tokens of context and has billions of learned
numbers (**parameters**, or weights) that turn that context into a guess about the next token. Pick a token,
add it to the text, guess again. A whole essay is just that loop run a few hundred times.

Everything else in this module (prompts, structured outputs, tools, streaming) is about controlling what goes
**into** that loop and checking what comes **out**.

## The loop, step by step

1. Your text is split into **tokens** (pieces of words; next lesson).
2. The model turns the tokens into numbers and runs them through its layers. The core building block is the
   **transformer**, whose *attention* step lets every token look at every earlier token to decide what matters.
3. The output is a score (a *logit*) for every token in its vocabulary, often 100,000 or more.
4. The scores become probabilities, and one token is **chosen** (lesson 3 covers how).
5. The chosen token is appended, and the loop repeats until the model produces a special *end* token, hits a
   stop sequence, or reaches the `max_tokens` limit you set.

That last point matters for your code: a reply can end because the model **finished**, or because it **ran out
of room**. Every API tells you which, in a field like `stop_reason` or `status`. You'll check it in every lab.

## How a model becomes a chat assistant

| Stage | What it learns | Result |
|---|---|---|
| Pre-training | Predict the next token over a huge amount of public and licensed text | Knows language, facts (imperfectly), code; continues any text |
| Instruction tuning | Examples of instructions and good answers | Answers questions instead of just continuing them |
| Preference training (for example RLHF) | People (or models) rank answers; the model learns to prefer the better ones | More helpful, more careful, follows a chat format |

A **chat format** is just a convention for marking who said what: a *system* (or *developer*) part with
instructions, then *user* and *assistant* turns. The API builds this format for you from a list of messages.

Some current models also **reason** (also called *thinking*) before they answer: they generate hidden working
tokens first. You pay for those tokens too, and they count against your output limit. The APIs let you choose
how much reasoning to do with an *effort* setting; the labs keep it low to save cost.

## A tiny model you can run

Real models are far too big for a browser, but the idea fits in a few lines. This "model" counts which word
follows which (a *bigram* model), then always picks the most common next word:

```python
from collections import Counter, defaultdict

text = "the cat sat on the mat . the cat ate . the dog sat ."
words = text.split()

follows = defaultdict(Counter)
for current, nxt in zip(words, words[1:]):
    follows[current][nxt] += 1

print(follows["the"])            # Counter({'cat': 2, 'mat': 1, 'dog': 1})
print(follows["the"].most_common(1)[0][0])    # cat
```

It has the same shape as an LLM: **context in, probabilities for the next token out, pick one, repeat**. The
difference is the context (one word here, a million tokens in a large model) and how the scores are computed
(counting here, a trained neural network there).

## What this means for the apps you build

- **Put facts in the prompt.** If an answer must be right, give the model the source text and ask it to use only that.
- **Check outputs.** Validate structure (lesson 6), check numbers, and never run what it says without rules (lesson 7 and 12).
- **Send the context every time.** Your app owns the history.
- **Measure, don't assume.** A change that looks better on one example can be worse on fifty. Module E covers evaluation.
- **Know when not to use an LLM.** If a regular expression, a database query or a formula does the job, it is cheaper, faster and always right.

## Picking a model

There are many models: large and small, hosted (Claude, OpenAI and others) and **open-weight** ones you can run
yourself (through Ollama, for example). Choose with these questions, in this order:

1. **Does it do the task well enough?** Test on 20 to 50 of your own examples, not on benchmarks ("Why evals", module F).
2. **Does it have the features you need?** Tool calling, structured outputs, images, a big enough context window.
3. **What does it cost and how fast is it?** Per token, at your volume (lesson 10).
4. **Where may the data go?** Hosted models send data to a provider; local models keep it on your machine.

Start with a **small, cheap** model and move up only for the cases it gets wrong. Many apps use two: a small one
for most requests and a bigger one for the hard ones.

## Worked example: generate text with the bigram model

```python
from collections import Counter, defaultdict

def train(text):
    words = text.split()
    model = defaultdict(Counter)
    for current, nxt in zip(words, words[1:]):
        model[current][nxt] += 1
    return model

def generate(model, start, n):
    out = [start]
    for _ in range(n):
        options = model.get(out[-1])
        if not options:
            break                                # nothing ever followed this word: stop, like an end token
        out.append(options.most_common(1)[0][0])
    return out

model = train("the cat sat on the mat . the cat ate . the dog sat .")
print(" ".join(generate(model, "the", 5)))       # the cat sat on the cat
```

Notice the output: "the cat sat on the cat". Every step was the most likely choice, and the result is still
nonsense. That's a small version of a real problem: **locally likely is not the same as correct**.

## Common mistakes

- Asking the model about events after its *training cutoff* and trusting the answer. Give it the information, or use a search tool.
- Building a chat app that sends only the newest message, then wondering why the model "forgot".
- Using an LLM for exact work (sums, dates, sorting a list) instead of normal code. Let the model call a tool for that (lesson 7).
- Believing a confident tone. Models sound just as sure when they're wrong.
- Ignoring the stop reason, so a reply cut off by `max_tokens` is shown as if it were complete.

## Interview questions

**1. Explain how an LLM generates a reply.**
The text is split into tokens; the model computes a probability for every possible next token; one is chosen
and appended; this repeats until an end token, a stop sequence or the token limit.

**2. What's the difference between pre-training and instruction tuning?**
Pre-training teaches next-token prediction on huge general text. Instruction tuning (and preference training)
then teaches the model to follow instructions and answer in a helpful chat format.

**3. What is a hallucination and how do you reduce it in an app?**
A fluent but false output. Reduce it by grounding (put the source text in the prompt and ask the model to cite
it), letting the model say "I don't know", using tools for exact facts, and checking outputs.

**4. Why doesn't a model remember earlier requests?**
The model is a function: request in, reply out. Any state, like chat history, is stored by the app and sent
again in each request.

**5. What is a reasoning (thinking) model and what does it change for cost?**
It generates hidden reasoning tokens before the answer. Those tokens are billed as output and use up the output
limit, so you control them with an effort setting and a sensible `max_tokens`.

## Predict the output

```python
from collections import Counter

c = Counter("a b a c a b".split())
print(c.most_common(2))
print(c["z"])
print(sum(c.values()))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[('a', 3), ('b', 2)]
0
6
```

`most_common(2)` gives the two highest counts. A missing key in a `Counter` is `0`, not an error. The counts add
up to the number of words.
