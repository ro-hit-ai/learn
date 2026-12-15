# Tokens and context windows

## 5-minute revision card

**Key rules**

- A **token** is a piece of text from the model's vocabulary: a whole common word, part of a rarer word, a
  space plus a word, or punctuation. In English, **1 token ≈ 4 characters ≈ ¾ of a word** (a rough guide).
- You are billed **per token**, separately for input and output. Output tokens usually cost several times more.
- The **context window** is the most tokens one request can hold: your input (system prompt, history, documents,
  tool definitions) **plus** the output the model writes, including hidden reasoning.
- `max_tokens` (Anthropic) / `max_output_tokens` (OpenAI Responses) caps the output. Set it on every call.
- Count tokens with the provider's own tool (a token-counting endpoint or tokenizer); the 4-characters rule is only for estimates.

**3 gotchas**

- Other languages, code, numbers and unusual words take **more** tokens per word than plain English.
- Different model families use different tokenizers, so the same text has different counts.
- A long context costs money and time on **every** request, and models can miss details in the middle of very long inputs.

**3 interview one-liners**

- *Why tokens and not words?* A fixed vocabulary of sub-word pieces can spell any text, including new words, code and typos.
- *What is the context window?* The maximum tokens a single request can contain, input and output together.
- *How do you handle a conversation longer than the window?* Trim or summarise old turns, or retrieve only the relevant parts.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Think of the context window as **a desk of a fixed size**. Everything the model can use for this one reply has
to be on the desk at once: your instructions, the conversation so far, any documents, the tool descriptions,
and the empty space it needs to write its answer. If the desk is full, something has to come off. Tokens are
the unit you measure the desk in.

## What tokens look like

A tokenizer splits text into pieces it has in its vocabulary. A common word with a leading space is often one
token; a long or rare word is several. Roughly:

| Text | Likely tokens |
|---|---|
| `Hello world` | `Hello`, ` world` |
| `unbelievably` | `un`, `belie`, `vably` (varies by tokenizer) |
| `2026-12-15` | several pieces: digits are split into small groups |
| `print("hi")` | `print`, `("`, `hi`, `")` |

The exact split depends on the tokenizer. **Never hard-code exact counts**; measure them.

## Counting tokens for real

- **Anthropic** has a token-counting endpoint: `client.messages.count_tokens(model=..., messages=..., system=...)`
  returns `input_tokens` for exactly the request you would send. It is free to call, though rate limited.
- **OpenAI** models use tokenizers you can run locally with the `tiktoken` library.
- **Ollama** reports `prompt_eval_count` and `eval_count` (input and output tokens) in its replies.
- **Every API returns usage after a call**: input and output token counts, plus cached tokens when caching is on.
  Log these; they are your real numbers.

## Context windows today

Context windows grew fast: many current models accept hundreds of thousands to about a million input tokens, and
small local models often 32,000 to 128,000. The cheap models used in this course's labs are examples:
`claude-haiku-5-5` and `gpt-6-luna` both accept about a million tokens; `qwen3:0.6b` on Ollama about 40,000.
Check the provider's model page for the number that applies to you, and remember:

- **Bigger isn't free.** You pay for every input token on every request, and long inputs are slower.
- **The window is shared.** Input + output (+ reasoning) must fit. A huge prompt leaves little room for the answer.
- **Long isn't the same as understood.** Put the most important instructions at the start or the end, and keep documents focused.

## Budgeting a request

```python
import math

def rough_tokens(text: str) -> int:
    return math.ceil(len(text) / 4)          # English estimate only

window = 40_000                               # a small local model
prompt = rough_tokens("x" * 120_000)          # a 120,000-character document
print(prompt)                                 # 30000
print(window - prompt)                        # 10000 left for instructions, history and the answer
```

## Worked example: keep a chat inside a budget

When a conversation grows, the simplest strategy is to keep the system prompt and drop the **oldest** turns
until it fits. (Lesson 9 adds summarising, which keeps more meaning.)

```python
import math

def rough_tokens(text):
    return math.ceil(len(text) / 4)

def trim_to_fit(messages, budget):
    system = [m for m in messages if m["role"] == "system"]
    rest = [m for m in messages if m["role"] != "system"]
    used = sum(rough_tokens(m["content"]) for m in system)
    kept = []
    for m in reversed(rest):                        # newest first
        cost = rough_tokens(m["content"])
        if used + cost > budget:
            break
        kept.append(m)
        used += cost
    return system + list(reversed(kept))

history = [{"role": "system", "content": "Be brief."},
           {"role": "user", "content": "a" * 400},
           {"role": "assistant", "content": "b" * 400},
           {"role": "user", "content": "What did I ask?"}]
print([m["role"] for m in trim_to_fit(history, 120)])   # ['system', 'assistant', 'user']
```

It keeps the newest messages that fit. In the lab project you'll also make sure the kept history starts with
a user turn, which some APIs require.

## Common mistakes

- Forgetting to leave room for the output, so a request with a huge prompt fails or gets a cut-off answer.
- Not setting `max_tokens`, so one bad prompt can produce (and bill) thousands of tokens.
- Pasting whole documents when only a few paragraphs are relevant. That's slower, costlier and often less accurate.
- Estimating tokens for Hindi, Japanese or code with the English rule. Measure instead.
- Dropping the system prompt when trimming history, so the model loses its instructions.

## Interview questions

**1. What is a token?**
A unit from the model's vocabulary, usually a word or a piece of a word. Models read and write tokens, and
APIs bill and limit by them.

**2. How do input and output share the context window?**
The window is the total for one request. Input tokens (system, history, documents, tools) plus the output
tokens (including reasoning) must fit within it.

**3. How would you count tokens before sending a request?**
With the provider's tool: Anthropic's count-tokens endpoint, OpenAI's `tiktoken`, or a local tokenizer. Use
the 4-characters rule only for quick estimates.

**4. A chat gets too long for the window. What are your options?**
Drop the oldest turns, summarise older turns into a short note, or store history elsewhere and retrieve only
the relevant parts. Keep the system prompt and the latest messages.

**5. Why might a model ignore something in a very long prompt?**
Attention spreads across everything, and models are measurably worse at using details buried in the middle of
long contexts. Put key instructions at the start or end and keep inputs focused.

## Predict the output

```python
import math

window, max_output = 1000, 300
for chars in [2000, 2800, 2801]:
    prompt = math.ceil(chars / 4)
    print(prompt, prompt + max_output <= window)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
500 True
700 True
701 False
```

`math.ceil` rounds up, so 2,801 characters is 701 tokens, and 701 + 300 is one token over the window.
