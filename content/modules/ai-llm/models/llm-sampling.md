# Sampling: temperature, top-p and getting repeatable answers

## 5-minute revision card

**Key rules**

- The model gives a score (**logit**) for every token. **Softmax** turns scores into probabilities that add up to 1.
- **Temperature** divides the scores before softmax. Below 1 sharpens the distribution (safer, more repetitive);
  above 1 flattens it (more varied, more mistakes). Temperature 0 means "always pick the top token" (greedy).
- **Top-p** (nucleus sampling) keeps only the most likely tokens whose probabilities add up to `p`, then samples among them.
- Support differs by provider: OpenAI-style APIs and Ollama accept `temperature` and `top_p`; Anthropic's current
  models reject non-default sampling values, and some reasoning models restrict them. Check the model page.
- Even temperature 0 isn't guaranteed identical every time on hosted APIs. Design for small variation.

**3 gotchas**

- Tuning temperature and top-p at the same time. Change one, and usually only if you have a measured reason.
- Using high temperature to get "creative" output and getting broken JSON instead.
- Expecting a fixed seed to make a hosted model exactly repeatable. It helps on local models; hosted APIs don't promise it.

**3 interview one-liners**

- *What does temperature do?* Scales the logits before softmax: low is focused, high is diverse.
- *What is top-p?* Sample only from the smallest set of tokens whose probabilities reach p.
- *How do you make LLM output reliable?* Clear prompts, structured outputs with validation, low randomness where supported, and tests on many examples.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Imagine the model writes each next token on a **raffle**. Every possible token gets tickets in proportion to its
probability. **Temperature** changes how unfair the raffle is: low temperature gives almost all tickets to the
favourite; high temperature spreads them out. **Top-p** throws away the tickets of the long tail of unlikely
tokens before drawing. Greedy decoding skips the raffle and always takes the favourite.

## Softmax with temperature

```python
import math

def softmax(logits, temperature=1.0):
    scaled = [x / temperature for x in logits]
    top = max(scaled)
    exps = [math.exp(x - top) for x in scaled]      # subtract the max so exp() can't overflow
    total = sum(exps)
    return [e / total for e in exps]

logits = [2.0, 1.0, 0.1]
print([round(p, 2) for p in softmax(logits, 1.0)])   # [0.66, 0.24, 0.1]
print([round(p, 2) for p in softmax(logits, 0.5)])   # [0.86, 0.12, 0.02]  sharper
print([round(p, 2) for p in softmax(logits, 2.0)])   # [0.5, 0.3, 0.19]   flatter
```

Temperature 0 would divide by zero, so libraries treat it as a special case: pick the highest score.

## Top-p

Sort tokens from most to least likely and keep adding them until their probabilities reach `p`. Sample only from
that set (after rescaling it to add up to 1). With `p = 0.9`, a confident model might keep 2 tokens; an unsure
one might keep 50. That adapts better than a fixed "top-k" count, which is why many APIs offer top-p.

## What the APIs let you set (checked December 2026)

| Provider style | temperature / top_p | Notes |
|---|---|---|
| OpenAI Responses and Chat Completions | Accepted on many models | Some reasoning models restrict or ignore them; see the model page |
| Ollama (local) | Accepted, plus `seed` | A fixed seed with the same model and settings gives repeatable output on your machine |
| Anthropic Messages (current Claude models) | Non-default values are rejected | Control behaviour with the prompt, `effort` and structured outputs instead |

The pattern across providers: as models reason more, **sampling knobs matter less and get restricted**. What
works everywhere is the same list: a clear prompt, examples, structured outputs, validation, and tests.

## When you'd still set them

- **Local models** (Ollama): a low temperature (0 to 0.3) for extraction and classification; a fixed `seed` for repeatable tests.
- **Generating varied options** (names, test data): a higher temperature, on a model that supports it.
- **Everything else**: leave the defaults and fix the prompt first.

```python
# OpenAI-style request on Ollama (illustration; not run here)
request = {"model": "qwen3:0.6b", "messages": [{"role": "user", "content": "Name a colour."}],
           "temperature": 0.2, "top_p": 0.9, "seed": 42, "max_tokens": 20}
```

## Two more limits: max tokens and stop sequences

Sampling decides **which** token comes next; two other settings decide **when to stop**:

- **The output limit** (`max_tokens` on Anthropic and Chat Completions, `max_output_tokens` on the Responses API)
  cuts the reply off after that many tokens. Always set it; check the stop reason to see whether it was hit.
- **Stop sequences** end the reply as soon as the model writes a given string, for example `"</answer>"`.
  Anthropic accepts `stop_sequences=[...]` (the reply then has `stop_reason == "stop_sequence"`); Chat Completions
  and Ollama accept `stop`. The Responses API has no stop parameter: ask for a clear format or use structured
  outputs instead.

## Worked example: choose the next token

```python
import math
import random

def softmax(logits, temperature):
    scaled = [x / temperature for x in logits.values()]
    top = max(scaled)
    exps = [math.exp(x - top) for x in scaled]
    total = sum(exps)
    return {tok: e / total for tok, e in zip(logits, exps)}

def choose(logits, temperature, rng):
    if temperature == 0:
        return max(logits, key=logits.get)            # greedy: no randomness
    probs = softmax(logits, temperature)
    r, running = rng.random(), 0.0
    for tok, p in probs.items():
        running += p
        if r < running:
            return tok
    return tok                                       # guard against rounding

logits = {"blue": 2.0, "green": 1.0, "purple": 0.1}
rng = random.Random(7)
print(choose(logits, 0, rng))                        # blue, every time
print([choose(logits, 1.0, rng) for _ in range(8)])  # mostly blue, sometimes green or purple
```

The cumulative trick (`running += p` until it passes a random number) is how you sample from any discrete
distribution. A fixed `random.Random(seed)` makes it repeatable, which is what `seed` does on a local model.

## Common mistakes

- Raising temperature to fix a bad prompt. It adds noise, not understanding.
- Copying `temperature=0` into code for a model that rejects it, and getting a 400 error. Read the model's docs.
- Testing a prompt once and assuming it always works. Run it on many examples ("Evals in CI", module F).
- Treating `seed` as a guarantee on hosted APIs.
- Using greedy decoding for long creative text: it tends to repeat itself.

## Interview questions

**1. Explain temperature.**
Logits are divided by the temperature before softmax. Low values make the top tokens even more likely; high
values flatten the distribution so less likely tokens are picked more often.

**2. Top-p versus top-k?**
Top-k keeps a fixed number of the most likely tokens. Top-p keeps however many it takes to reach a probability
mass p, so it adapts to how confident the model is.

**3. How do you get deterministic output?**
Locally: temperature 0 or a fixed seed with the same model and settings. Hosted: you can't fully guarantee it,
so constrain the output (structured outputs), validate it, and design tests that accept small variations.

**4. Why would an API reject temperature for some models?**
For models that reason before answering, the provider tunes sampling for quality and safety and offers other
controls (like effort), so it restricts those parameters.

**5. What setting would you use for data extraction?**
The lowest randomness the model supports, plus a JSON schema for the output and validation in code. The schema
and validation do most of the work.

## Predict the output

```python
import math

def softmax(xs, t):
    exps = [math.exp(x / t) for x in xs]
    s = sum(exps)
    return [round(e / s, 2) for e in exps]

print(softmax([1.0, 1.0], 0.5))
print(softmax([2.0, 0.0], 1.0))
print(softmax([2.0, 0.0], 100.0))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[0.5, 0.5]
[0.88, 0.12]
[0.5, 0.5]
```

Equal scores always give equal probabilities, whatever the temperature. A very high temperature makes even very
different scores almost equally likely.
