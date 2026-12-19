# Cost and latency: pricing, caching, batching and routing

## 5-minute revision card

**Key rules**

- Cost per request = input tokens × input price + output tokens × output price (prices are **per million
  tokens**). Output usually costs about 5 times more than input.
- **Prompt caching**: a repeated **prefix** (long system prompt, tool list, documents) is stored for a while and
  re-read at about **10%** of the input price. Writing it costs a little more (about 1.25× for the default
  lifetime on both main providers). Stable content goes **first**, changing content **last**.
- **Batch** APIs run non-urgent requests within hours at about half price.
- Latency ≈ **time to first token** + output tokens ÷ generation speed. Fewer output tokens and less reasoning
  are the biggest wins; streaming hides the rest.
- **Route**: send easy requests to a small, cheap model and only hard ones to a bigger model. Measure that
  quality holds ("Evals in CI", module F).

**3 gotchas**

- A timestamp or user id at the **start** of the system prompt changes the prefix every time, so the cache never hits.
- Reasoning tokens are billed as output. High effort on a simple task multiplies the bill.
- Counting the price of one request and forgetting retries, tool-loop steps and the summarising calls.

**3 interview one-liners**

- *How do you cut LLM costs?* Cache stable prefixes, cap and shorten outputs, lower reasoning effort, route to smaller models, batch offline work, and send less context.
- *What breaks prompt caching?* Any change before the cached point: reordered tools, a timestamp in the system prompt, edited earlier messages.
- *What is TTFT and how do you lower it?* Time to first token; shorter prompts, caching, less reasoning, smaller models, and nearby regions lower it.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

An LLM bill is a **taxi meter**: a small charge per kilometre of reading (input) and a bigger charge per
kilometre of writing (output). Caching is a **season ticket** for a route you take every day: the same opening
stretch costs a tenth. Batching is **travelling off-peak**. Routing is **taking the bus** when you don't need a taxi.

## Prices (checked December 2026)

Per million tokens, for the cheap models this course uses:

| Model | Input | Cached read | Cache write | Output |
|---|---|---|---|---|
| `claude-haiku-5-5` (Anthropic) | $0.10 | about $0.01 | about $0.125 | $0.50 |
| `gpt-6-luna` (OpenAI) | $0.10 | $0.01 | $0.125 | $0.50 |
| `qwen3:0.6b` (Ollama, your machine) | $0 | n/a | n/a | $0 (your electricity and hardware) |

Bigger models cost 10 to 100 times more per token. Prices change often: **read the pricing page** before you
estimate, and keep prices in one config place, not scattered through code.

```python
def cost(input_tokens, output_tokens, price_in, price_out):
    return (input_tokens * price_in + output_tokens * price_out) / 1_000_000

# A 2,000-token prompt and a 300-token answer on a $0.10 / $0.50 model:
print(f"${cost(2000, 300, 0.10, 0.50):.6f}")          # $0.000350
print(f"${cost(2000, 300, 0.10, 0.50) * 100_000:.2f} per 100,000 requests")
```

## Prompt caching on both providers

Both providers cache **prefixes**: the request is read from the start, and the longest part that exactly matches
a recent request is reused. So order your request: **tools → system prompt → long shared documents → history →
the new question**.

```python
# Not run in this course's checks: needs your own key. Field names from current docs (December 2026).
import anthropic
from openai import OpenAI

LONG_RULES = open("policy.md").read()       # thousands of tokens that every request shares

# Anthropic: switch on caching; the API caches up to the last cacheable block.
r = anthropic.Anthropic().messages.create(
    model="claude-haiku-5-5", max_tokens=300, output_config={"effort": "low"},
    cache_control={"type": "ephemeral"},          # default lifetime about 5 minutes; "ttl": "1h" costs more to write
    system=LONG_RULES,
    messages=[{"role": "user", "content": "Can I return an opened item?"}])
print(r.usage.cache_creation_input_tokens, r.usage.cache_read_input_tokens)

# OpenAI: caching is automatic for prompts of 1,024 tokens or more. Put reusable instructions in a
# developer message at the start of input (top-level instructions aren't cached on newer models).
r = OpenAI().responses.create(
    model="gpt-6-luna", max_output_tokens=300, reasoning={"effort": "low"}, store=False,
    prompt_cache_key="returns-bot",               # helps similar requests reach the same cache
    input=[{"role": "developer", "content": LONG_RULES},
           {"role": "user", "content": "Can I return an opened item?"}])
print(r.usage.input_tokens_details.cached_tokens)
```

Check the usage numbers: if cached tokens stay at 0 across repeated requests, something at the start of your
prompt is changing. Prompts shorter than the provider's minimum (about 1,024 tokens on OpenAI; it depends on
the model for Claude) are never cached.

## Latency

| Part | What drives it | How to cut it |
|---|---|---|
| Network and queueing | Distance, provider load | Nearby region, priority tiers (cost more) |
| Time to first token | Prompt length, reasoning before the answer | Shorter prompts, caching, lower effort |
| Generation | Number of output tokens ÷ tokens per second | Ask for less, cap `max_tokens`, smaller model |
| Your code | Sequential calls, tool round trips | Run independent calls in parallel, fewer steps |

A model that writes 100 tokens per second takes 3 seconds for a 300-token answer, whatever you do. Asking for
"at most 3 bullet points" is often the best latency fix there is.

## Batching and routing

- **Batch**: both providers offer batch APIs for jobs that can wait (nightly summaries, evaluations, back-fills):
  you upload many requests and collect the results later, at roughly half price.
- **Routing**: a cheap first step decides where a request goes, for example by length, by a keyword rule, or by a
  small model's classification. Measure quality per route before and after.
- **Effort**: reasoning models let you choose how much to think. `low` for classification and extraction;
  higher only where a test set shows it helps.

## Worked example: price a month of traffic

```python
PRICES = {"input": 0.10, "cache_read": 0.01, "cache_write": 0.125, "output": 0.50}   # $ per million

def request_cost(prompt_tokens, cached_tokens, output_tokens, prices, first=False):
    fresh = prompt_tokens - cached_tokens
    cache_price = prices["cache_write"] if first else prices["cache_read"]
    return (fresh * prices["input"] + cached_tokens * cache_price + output_tokens * prices["output"]) / 1e6

per_day = 10_000
no_cache = request_cost(3000, 0, 200, PRICES) * per_day * 30
cached = request_cost(3000, 2500, 200, PRICES) * per_day * 30
print(f"${no_cache:.2f} vs ${cached:.2f} per month")          # $120.00 vs $52.50 per month
```

A 2,500-token shared prefix cut the bill by more than half (56%). Output (200 tokens × $0.50) is now the biggest part, so the
next lever is shorter answers.

## Common mistakes

- Estimating from one example. Log real usage per route and compute from that.
- Putting the date, user name or request id at the top of the system prompt, breaking the cache.
- Reaching for the biggest model "to be safe". Start small and move up only for the cases that fail.
- Leaving `max_tokens` at a huge default. One runaway answer costs as much as hundreds of normal ones.
- Optimising cost without a quality check. A cheaper setup that's wrong more often isn't cheaper.

## Interview questions

**1. How do you estimate the monthly cost of an LLM feature?**
Measure typical input, cached and output tokens per request (including retries and tool steps), multiply by
prices and by expected traffic, and add a margin. Then track real usage.

**2. How does prompt caching work and how do you get it to hit?**
The provider stores the processed prefix of a prompt for a short time; later requests with an identical prefix
reuse it at a fraction of the price and with lower TTFT. Keep stable parts first and identical, volatile parts last.

**3. What are the main levers for latency?**
Fewer output tokens, less reasoning, smaller or faster models, shorter or cached prompts, streaming, parallel
calls and fewer round trips.

**4. When would you use a batch API?**
For work nobody waits for: offline classification, nightly reports, evaluations. It's about half price, with
results within hours.

**5. What is model routing?**
Sending each request to the cheapest model that handles it well, decided by rules or a small classifier, with
quality measured per route.

## Predict the output

```python
def cost(i, o, pi, po):
    return (i * pi + o * po) / 1_000_000

print(round(cost(1_000_000, 0, 0.10, 0.50), 2))
print(round(cost(0, 1_000_000, 0.10, 0.50), 2))
print(round(cost(4000, 1000, 0.10, 0.50) * 1000, 2))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.1
0.5
0.9
```

One million input tokens cost the input price, one million output tokens the output price. 1,000 requests of
4,000 in and 1,000 out: $0.40 of input plus $0.50 of output.
