# Hugging Face, fine-tuning and LoRA

## 5-minute revision card

**Key rules**

- **Prompt first, then RAG, then fine-tune.** Each step costs more to build and to keep.
- RAG changes what the model **knows** right now. Fine-tuning changes how it **behaves**.
- The **Hugging Face Hub** is a library of open models, data sets and demos. Read the **model card** and the **licence** before you use one.
- `pipeline(...)` from `transformers` runs an open model in a few lines, on your own machine.
- **LoRA** freezes the big model and trains two thin matrices next to it. Cheap to train and tiny to store.

**3 gotchas**

- Fine-tuning to teach facts. It doesn't learn them reliably, and tomorrow's price needs new training.
- Model files in the **pickle** format can run code when you load them. Prefer `safetensors` and sources you trust.
- No golden set before you begin. Then nobody can say if the expensive model is better.

**3 interview one-liners**

- *RAG or fine-tuning?* RAG for facts that change or need a source. Fine-tuning for a fixed style or task, with many good examples.
- *What's LoRA?* A small, low-rank change next to frozen weights: often under 1% of the numbers are trained.
- *What's a model card?* The page that says what a model is for, how it was trained, its limits and its licence.

---

**Track:** AI Engineer · **Light ML foundations (stretch)**. Optional, and it runs on an ordinary laptop.

## Mental model

A new colleague at the bike shop. You can **tell** them what to do today (prompting). You can give them the **handbook** to look things up in (RAG). Or you send them on a **course** for two months (fine-tuning). Nobody books a course because someone didn't know today's price.
And LoRA? That's a small booklet of notes on top of what they already learned at school. School stays as it was, and you can swap the booklet.

## Which one do I need?

| Problem | First try | Why |
|---|---|---|
| wrong format or tone | prompt with 3 examples, structured output | works today, changes in a minute |
| doesn't know our prices | RAG or a tool | facts change, and you want a source |
| must **do** something | tools | no training replaces an action |
| the prompt has 40 examples and is still not steady | fine-tuning | the examples move into the weights |
| a simple task, a million times a day | fine-tune a **small** model, or a classic classifier | cheaper and faster per call |
| has to run without internet, on your own machine | an open model, perhaps fine-tuned | no data leaves the building |

You can combine them. A fine-tuned model that always answers in your format, plus RAG for the facts, is a normal design.

What fine-tuning really costs isn't the training. It's **a few hundred good examples**, an evaluation, hosting, and doing it all again when a better base model appears. In practice, a newer model with a good prompt often overtakes last year's fine-tuned one.

### What providers offer

This changes quickly. As of December 2026, according to their documentation:

- **OpenAI**: the self-serve fine-tuning service was shut down on 15 December 2026. You can't create new jobs. Models that were already fine-tuned keep working until their base model is switched off.
- **Claude API**: doesn't offer fine-tuning at the moment.
- **Open models**: you can fine-tune them yourself, on your own or rented graphics cards. That's where LoRA comes in.

Check the pages at the end before you plan with any of this.

## The Hugging Face Hub

Think of GitHub for models. A model repo has the weights, the settings, the tokenizer and a **model card**. Read in this order:

1. **Licence.** Apache-2.0 and MIT are easy. Some models have their own terms, or forbid commercial use.
2. **Intended use and limits.** Which language? Trained on what?
3. **Size.** As a rule: billions of parameters × 2 = gigabytes of memory at 16 bits. A model with 7 billion needs about 14 GB. With 4 bits (**quantised**) it's about 4 GB, and it loses some quality.
4. **File format.** `safetensors` holds only numbers. Pickle files (often `.bin` or `.pt`) can hide code.
5. **Who published it**, and when was it last updated?

## Running a model with `transformers`

This is all you need to classify text with an open model:

```python
# Not run in this course's checks: it needs PyTorch and a model, together over 420 MB to download.
# pip install torch transformers
from transformers import pipeline

classify = pipeline(task="text-classification", model="distilbert/distilbert-base-uncased-finetuned-sst-2-english")
print(classify(["The bike was perfect!", "The brakes were broken."]))      # a list with a label and a score for each text
```

**You don't need to install this for the course.** Here's what it costs, so you can decide:

| Part | Download |
|---|---|
| PyTorch for the processor | about 132 MB |
| `transformers` and what it needs | about 30 MB |
| this model | about 268 MB |
| on the disk, unpacked | probably more than 1 GB (an estimate) |

If you want to see such a model without installing anything, open its page on the Hub. Many pages have a box where you can try a text. Don't type in anything private.

A pipeline is the tokenizer, the model and the step from scores to labels in one object. You've seen that idea in scikit-learn. Other tasks are `"text-generation"`, `"feature-extraction"` (embeddings) and `"automatic-speech-recognition"`. Models are stored in a cache folder in your home directory, so look there when your disk is full.

## The LoRA idea

Full fine-tuning changes **every** number. For a model with 7 billion that needs a lot of memory, and you get a second copy of 14 GB for every task.

People noticed that the **change** you need is simple. It can be written as a tall thin matrix times a short wide one:

```text
new weights = W (frozen)  +  scale * B @ A

W: 1000 x 1000 = 1,000,000 numbers
B: 1000 x 8  and  A: 8 x 1000 = 16,000 numbers   (1.6%)
```

The 8 is the **rank**: how many independent directions the change may have. `scale` is `alpha / rank`.

## Worked example: LoRA in NumPy

This is the real idea, small enough to read. You build it in the practice, and it needs only NumPy:

```python
# lora.py: the LoRA idea in NumPy. The big matrix stays frozen, and two thin ones learn the change.
import numpy as np


class LoRALayer:
    """Computes x @ (W + scale * B @ A).T. Only A and B are trained."""

    def __init__(self, W: np.ndarray, rank: int, alpha: float, seed: int = 0):
        out_size, in_size = W.shape
        self.W = W                                                              # frozen: never changed here
        self.A = np.random.default_rng(seed).normal(0, 0.1, (rank, in_size))    # small random numbers
        self.B = np.zeros((out_size, rank))                                     # zeros: at the start nothing changes
        self.scale = alpha / rank

    def forward(self, x: np.ndarray) -> np.ndarray:
        return x @ self.W.T + self.scale * (x @ self.A.T) @ self.B.T

    def train_step(self, x: np.ndarray, target: np.ndarray, step: float) -> float:
        """One step of gradient descent. Returns the error (mean squared) before the step."""
        wrong = self.forward(x) - target
        slope = 2 * self.scale / wrong.size
        grad_B = slope * wrong.T @ (x @ self.A.T)
        grad_A = slope * (wrong @ self.B).T @ x
        self.A -= step * grad_A
        self.B -= step * grad_B
        return float(np.mean(wrong ** 2))

    def trainable(self) -> int:
        return self.A.size + self.B.size

    def merged(self) -> np.ndarray:
        """One ordinary matrix again: just as fast as before, and no extra files."""
        return self.W + self.scale * self.B @ self.A


def new_task(size: int, rank: int, examples: int, seed: int):
    """A "trained" matrix, and examples for a task that needs a small (low-rank) change of it."""
    rng = np.random.default_rng(seed)
    W = rng.normal(0, 1, (size, size)) / np.sqrt(size)
    change = rng.normal(0, 1, (size, rank)) @ rng.normal(0, 1, (rank, size)) / size
    x = rng.normal(0, 1, (examples, size))
    return W, x, x @ (W + change).T


if __name__ == "__main__":
    W, x, target = new_task(size=64, rank=2, examples=400, seed=1)
    layer = LoRALayer(W, rank=4, alpha=8)
    print(f"full matrix: {W.size} numbers, LoRA trains {layer.trainable()} ({layer.trainable() / W.size:.0%})")
    for epoch in range(61):
        error = layer.train_step(x, target, step=5.0)
        if epoch % 15 == 0:
            print(f"epoch {epoch:2}  error {error:.5f}")
```

```text
full matrix: 4096 numbers, LoRA trains 512 (12%)
epoch  0  error 0.02278
epoch 15  error 0.00922
epoch 30  error 0.00131
epoch 45  error 0.00024
epoch 60  error 0.00005
```

- **`B` starts with zeros**, so `B @ A` is zero. On the first day the model behaves exactly as before. Good: you begin from something that works.
- **`A` starts with small random numbers.** If both were zero, both slopes would be zero, and nothing would ever be learned.
- **`train_step`** is the gradient descent from the last lesson. `W` is used, but never changed.
- **The task needs a change of rank 2**, and we allow 4, so it can be learned well. One of the tests shows what happens when the rank is too small.
- **`merged`** adds the change into one matrix. Then it's as fast as before. Or you keep it apart, and load a different small file for each customer on top of one big model.

12% looks like a lot. It's only because our matrix is tiny. The bigger the matrix, the smaller the share. The documentation of PEFT, the Hugging Face library for this, shows a real case with a model of 1.2 billion: 851,968 trained numbers, so **0.07%**.

### The same with the real libraries

```python
# Not run in this course's checks: it needs PyTorch, peft and a large model, and in practice a graphics card.
from peft import LoraConfig, TaskType, get_peft_model
from transformers import AutoModelForCausalLM

model = AutoModelForCausalLM.from_pretrained("the-model-you-chose")
config = LoraConfig(task_type=TaskType.CAUSAL_LM, r=8, lora_alpha=32, lora_dropout=0.1, target_modules=["q_proj", "v_proj"])
model = get_peft_model(model, config)
model.print_trainable_parameters()
# ... train with your examples, then:
model.save_pretrained("my-adapter")         # saves only A and B, not the big model
```

You know each word now: `r` is the rank, `lora_alpha` gives the scale, and `q_proj` and `v_proj` are the matrices that make the queries and values of attention. **QLoRA** does the same on a model that's stored with 4 bits, so it fits on a smaller card.

## Your training data

Each example is a conversation with the answer you want, one JSON object per line (JSONL):

```json
{"messages": [{"role": "user", "content": "Can I cancel today?"}, {"role": "assistant", "content": "Yes, up to 24 hours before. After that we keep 50%."}]}
```

- **Fifty excellent examples beat a thousand mixed ones.** The model also learns your mistakes.
- Use the same system prompt as in production.
- No personal data. What's in the weights can't be deleted again for one customer.
- Cut off a validation part **before** you start, and compare with your best prompt on the same golden set. Watch for overfitting: the training loss falls, and the validation loss rises.
- Also test what worked before. A model that learned your format can get worse at other things (**catastrophic forgetting**).

## Common mistakes

- Fine-tuning before trying five examples in the prompt.
- Training on answers of another model without reading its terms. Some forbid it.
- Choosing a model by downloads, and reading the licence after the launch.
- `trust_remote_code=True` without reading that code. It runs on your machine.

## Interview questions

**1. Prompting, RAG or fine-tuning: how do you decide?**
I start with a prompt and a golden set. If facts are missing, I add RAG or tools. If the behaviour still isn't steady, or a small model must do one task very often, I look at fine-tuning, if I have hundreds of good examples.

**2. Explain LoRA.**
The original weights stay frozen. Next to some matrices we train two thin ones whose product is the change. That's often under 1% of the numbers, so it needs less memory, and the result is a small file you can swap.

**3. Does fine-tuning stop hallucinations?**
No. It can teach a model to say "I don't know" more often, but it doesn't make facts reliable. For facts I use retrieval with sources, and I check them.

**4. What do you check before using a model from the Hub?**
Licence, model card, size against my hardware, safetensors format, the publisher, and then my own evaluation. Public scores say little about my task.

**5. Your fine-tuned model is better on the training task and users complain. What happened?**
Perhaps it overfitted, or it got worse on tasks that weren't in the examples, or production uses another prompt. I'd run the old golden set on both models and compare case by case.

## Predict the output

```python
size, rank = 4096, 16
full = size * size
lora = 2 * size * rank
print(full, lora, f"{lora / full:.2%}")

billions, bits = 7, 4
print(billions * bits / 8, "GB")

A, B = [[1, 2]], [[0], [0]]             # rank 1: B is 2 x 1, A is 1 x 2
print([[b[0] * a for a in A[0]] for b in B])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
16777216 131072 0.78%
3.5 GB
[[0, 0], [0, 0]]
```

LoRA trains less than 1% of this matrix. Seven billion numbers of 4 bits are 3.5 GB (plus some memory for running). And with `B` at zero, the change is zero, so training starts from the original model.
