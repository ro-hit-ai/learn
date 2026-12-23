# Running open models: memory, speed and cost

## 5-minute revision card

**Key rules**

- Size in memory ≈ parameters × bits / 8. 8 billion at 4 bits are about 4 GB, plus some extra.
- Then comes the memory for the **context** (the KV cache). It grows with each token and each user at the same time.
- **Quantization** stores the weights with fewer bits: smaller and faster, a little less exact. 4 bits are a common choice.
- On a processor (CPU), speed is limited by the **memory bandwidth**: roughly bandwidth / size of the model.
- Self-hosting pays for privacy, for working offline and for steady high load. Rarely for a few requests a day.

**3 gotchas**

- "It fits" with an empty context, and crashes at the tenth user.
- "Open" isn't one licence. Some forbid certain uses, or set conditions for large companies.
- Comparing the price per token with a server that does nothing at night.

**3 interview one-liners**

- *How much memory does it need?* Weights by parameters and bits, plus the KV cache by context length and users, plus a reserve.
- *Why is it slow on a laptop?* For each token, all the weights have to travel from memory to the processor.
- *When do you host yourself?* When the data mustn't leave, or when the load is so steady that the machine is busy.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

A **cook with a very thick cookbook** who has to leaf through the **whole** book for each single word. How fast they think hardly matters. What matters is how fast they can turn pages. A smaller print (quantization) makes the book thinner. And next to it lies the order pad (the KV cache): it gets longer with each word of the conversation, and each guest needs their own.

Everything in this lesson runs on your processor, and **you don't need to download anything**. You calculate first. That's also the right order at work.

## Does it fit?

```python
# fit.py: do the sums before you download 5 GB.
def weights_gb(params_billion, bits):
    return params_billion * bits / 8


def kv_gb(layers, kv_heads, head_dim, context, users=1, bytes_each=2):
    """Two tables (keys and values) for each layer, one entry for each token of each user."""
    return 2 * layers * kv_heads * head_dim * bytes_each * context * users / 1e9


# An 8-billion model with 32 layers, 8 KV heads of size 128 (the shape of Llama 3.1 8B)
for bits in (16, 8, 4):
    print(bits, "bits:", weights_gb(8, bits), "GB")
for context, users in ((8_000, 1), (8_000, 10), (128_000, 1)):
    print(context, "tokens,", users, "user(s):", round(kv_gb(32, 8, 128, context, users), 1), "GB")
```

```text
16 bits: 16.0 GB
8 bits: 8.0 GB
4 bits: 4.0 GB
8000 tokens, 1 user(s): 1.0 GB
8000 tokens, 10 user(s): 10.5 GB
128000 tokens, 1 user(s): 16.8 GB
```

With 4 bits the model itself is small. Ten people with a normal context need more than twice as much as the model. The numbers for layers and heads are in the file `config.json` of each model. Real files are a little larger than the formula says, because some parts keep more bits. Add 10 to 20% as a reserve.

## What quantization does

Each weight is a number such as 0.0313. With 4 bits there are only 16 different values. So you take a small group of weights, note its largest value (the **scale**), and store for each weight only which of the steps is nearest.

```python
def quantize(weights, bits):
    top = 2 ** (bits - 1) - 1                       # 4 bits: whole numbers from -7 to 7
    scale = max(abs(w) for w in weights) / top or 1.0
    return [round(w / scale) for w in weights], scale


def restore(small, scale):
    return [n * scale for n in small]


calm = [0.03, -0.01, 0.07, 0.02]
wild = [0.03, -0.01, 0.07, 2.10]                    # one large value
for group in (calm, wild):
    small, scale = quantize(group, 4)
    print(small, [round(w, 2) for w in restore(small, scale)])
```

```text
[3, -1, 7, 2] [0.03, -0.01, 0.07, 0.02]
[0, 0, 0, 7] [0.0, 0.0, 0.0, 2.1]
```

One outlier, and the small weights are all zero. That's why real methods work with small groups and treat outliers separately. And that's why two files, both with "4 bits", can differ in quality.

What does it cost you in quality? Nobody can say in general. 8 bits is hardly noticeable for most tasks, 4 bits often fine, and below that it usually goes down quickly. Long calculations, rare languages and exact formats suffer first. **Your own test cases decide.**

## How fast on a processor?

For each new token, all the weights are read once. So there's an upper limit:

```python
def max_tokens_per_second(bandwidth_gb, model_gb):
    return round(bandwidth_gb / model_gb, 1)


for name, gb in (("0.6B, 4 bits", 0.4), ("8B, 4 bits", 4.0), ("8B, 16 bits", 16.0)):
    print(name, max_tokens_per_second(40, gb))
```

```text
0.6B, 4 bits 100.0
8B, 4 bits 10.0
8B, 16 bits 2.5
```

40 GB per second is a typical value for a laptop, an assumption for this sum. Reality is slower. People read about 5 tokens per second, so 10 is pleasant in a chat and hopeless for 10,000 documents. (Some models, called *mixture of experts*, read only a part of their weights for each token. They need the memory, but are faster than this formula says.)

Reading a long prompt is a different matter: there the arithmetic counts, and a processor is slow at it. A prompt of 5,000 tokens can take a minute before the first word appears.

## Is it cheaper?

```python
def busy_hours_to_break_even(server_per_month, tokens_per_second, api_price_per_million):
    """How many hours a month must the server write at full speed to cost less than the API?"""
    tokens_needed = server_per_month / api_price_per_million * 1_000_000
    return round(tokens_needed / tokens_per_second / 3600)


print(busy_hours_to_break_even(60, 10, 0.50))         # a small server without a graphics card
print(busy_hours_to_break_even(900, 1500, 0.50))      # one with a graphics card, many requests at once
```

```text
3333
333
```

A month has about 730 hours. So the first server can **never** win on price alone, and the second one only if it's busy for almost half of the time. (The server prices and speeds are invented, 0.50 dollars is the price for output of the small models in this course, December 2026. Put in your own numbers.) Your working time isn't in there yet: updates, monitoring, and the night when the disk is full.

## Then why do it at all?

- **The data may not leave the house**: a hospital, a law firm, a contract.
- **No internet**: a ship, a factory, a device.
- **A steady heavy load**, day and night, with a small model that's good enough.
- **You need control**: exactly this version for five years, or your own LoRA.
- **Learning.** A good reason, and the cheapest.

## Tools

| Tool | For |
|---|---|
| Ollama, LM Studio | trying it out on your own machine |
| llama.cpp | small machines, processor, files in the GGUF format |
| vLLM, SGLang | servers with graphics cards and many users at once |

Most offer an interface in the style of OpenAI, so your `LLMClient` from module C only needs another address. Many users at the same time only work well with **continuous batching**: new requests join while others are still being written. That's the main reason to use a real server program and not a simple loop.

**If you want to try it (optional):** Ollama with `qwen3:0.6b`, a download of 523 MB, as in "Your first LLM call". Measure the tokens per second, and compare with the formula. Not run in this course's checks.

## Common mistakes

- Choosing the largest model that just fits. Then there's no room for the context.
- Judging quality by three nice answers.
- A model server that's open to the internet, without a login. Some tools have none by default.
- Forgetting the chat template. With the wrong one the model answers, only strangely.

## Interview questions

**1. How much memory does a 70B model need?**
At 4 bits about 35 GB for the weights, plus the KV cache, which depends on context and users, plus a reserve. So not on one normal graphics card with 24 GB.

**2. What's quantization, and what does it cost?**
Weights with fewer bits. Less memory, faster reading, small errors. I measure on my own cases whether 4 bits are enough.

**3. Why does the memory grow while the model is running?**
Because of the KV cache: for each token of each conversation, the keys and values are kept, so that they don't have to be calculated again.

**4. API or self-hosted: how do you decide?**
First the rules: may the data leave? Then the load: how many hours is the machine really busy? Then quality on our cases, and who takes care of it at night.

**5. What do you check in a licence?**
Commercial use, conditions for size or purpose, whether I may pass on a changed model, and what applies to the outputs. If in doubt, the legal department decides and not the engineer.

## Predict the output

```python
memory = 16
model = 8 * 4 / 8
per_user = 1.05
reserve = 2
print(model)
print(int((memory - model - reserve) // per_user))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
4.0
9
```

16 GB, minus 4 for the model, minus 2 as a reserve, leaves 10. With about 1.05 GB for each user (8,000 tokens), 9 people fit at the same time. The tenth has to wait. Better in a queue than with a crash.
