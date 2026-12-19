# Neural networks and transformers in plain words

## 5-minute revision card

**Key rules**

- A **neuron** adds up weighted inputs and bends the result. That's logistic regression with a new name.
- **Layers** of neurons can learn shapes that one neuron can't.
- **Training** is a loop: predict, measure the error (**loss**), find the slope for each weight, take a small step downhill.
- **Attention** lets every token look at the others, and take a mix of what's useful to it.
- A **language model** is many layers of attention and small networks, trained to predict the next token.

**3 gotchas**

- Without a bend (an **activation**) between them, ten layers are worth one.
- A learning rate that's too big jumps over the valley. One that's too small never arrives.
- Attention weights aren't an explanation of why a model said something.

**3 interview one-liners**

- *What's backpropagation?* The chain rule from back to front, so each weight learns how much it added to the error.
- *Query, key, value?* What I'm looking for, what I offer, and what I hand over if you pick me.
- *Why do transformers need positions?* Attention sees a set of tokens. Without positions, "dog bites man" and "man bites dog" look the same.

---

**Track:** AI Engineer · **Light ML foundations (stretch)**. Optional, and it runs on an ordinary laptop.

## Mental model

You're on a **hill in thick fog** and want to go down to the valley. You can't see it. But you feel with your feet which way is steepest, take a step, and feel again. That's training. The height is the error, and your position is the weights. A big model does the same with billions of directions at once.

## One neuron

```text
days ahead * 6.9  +  price * 3.8  +  (-0.6)   ->  S-curve (sigmoid)  ->  0.93 "will be cancelled"
   input     weight                  bias          activation               output
```

You know this: it's logistic regression. New is **how** it learns. We start with zeros, and the neuron improves itself, step by step:

```python
# neuron.py
import numpy as np

# One neuron learns: will this booking be cancelled? Inputs: days ahead and price, both scaled to about -1..1.
rng = np.random.default_rng(0)
X = rng.uniform(-1, 1, (200, 2))
y = (2 * X[:, 0] + X[:, 1] > 0.3).astype(float)

w, b, step = np.zeros(2), 0.0, 1.0
for epoch in range(201):
    p = 1 / (1 + np.exp(-(X @ w + b)))                          # 1. predict
    loss = -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))    # 2. how wrong?
    if epoch % 50 == 0:
        print(f"epoch {epoch:3}  loss {loss:.3f}  right {np.mean((p > 0.5) == y):.0%}")
    w -= step * X.T @ (p - y) / len(y)                          # 3. which way is down? Take a step.
    b -= step * np.mean(p - y)
print("weights", w.round(1), "start", round(b, 1))
```

```text
epoch   0  loss 0.693  right 48%
epoch  50  loss 0.204  right 97%
epoch 100  loss 0.151  right 97%
epoch 150  loss 0.127  right 98%
epoch 200  loss 0.112  right 98%
weights [6.9 3.8] start -0.6
```

- **Epoch 0**: all weights are 0, so every answer is 50%, and the loss is 0.693. No better than a coin.
- **The loss** punishes confident mistakes most. Saying 99% and being wrong costs far more than saying 60% and being wrong.
- **The slope** (the **gradient**) tells for each weight: if I turn this up a little, does the error grow? Then we turn it the other way.
- **`step`** is the **learning rate**.
- The loss falls fast, then slowly. The share of right answers hardly moves after epoch 50, while the loss still does: the model only gets more sure of itself.
- We made the data with twice as much weight on the days. The neuron found 6.9 against 3.8, so about the same relation.

Real training uses a few rows per step (a **batch**), not all. That's **stochastic gradient descent**. It's faster and the shaking even helps. **Adam** is a popular version that chooses the step size for each weight by itself.

## Why layers?

One neuron can only draw a **straight** border. "Cancelled if it's very early **or** very late" has two borders. So use several neurons side by side (a **layer**), and put another layer on top that combines their answers. In the assignment you build the smallest example where one neuron fails and a hidden layer works.

Between the layers there must be a bend, such as **ReLU**: negative becomes 0, positive stays. Without it the sums of sums are only one big sum, so again a straight line.

**Backpropagation** finds the slopes in all layers: first for the last layer, then use that result for the one before, and so on. Libraries such as PyTorch do this for you. You only write the forward part.

## From words to numbers

A network wants numbers. As you saw in "How language models work", text becomes tokens, and each token becomes a long list of numbers, an **embedding**. At first these are random. Training moves them until tokens that are used alike are close together.

But the word "light" in "a light bike" and in "switch on the light" starts with the same numbers. It needs its neighbours to know what it means. That's the job of attention.

## Attention

Read: *"The bike broke when Ana rode it."* To understand "it", you look back to "bike". Attention does this with three lists of numbers for each token:

- **Query**: what am I looking for?
- **Key**: what do I have to offer?
- **Value**: what do I hand over if you pick me?

Think of a library. Your question is the query, the labels on the backs of the books are the keys, and the text inside is the value. But you don't take one book. You take a bit of each, and more from those that fit better.

```python
# attention.py
import numpy as np


def softmax(x):
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)


def attention(Q, K, V, causal=False):
    scores = Q @ K.T / np.sqrt(K.shape[1])              # how well does each question fit each label?
    if causal:
        scores = np.where(np.tri(len(Q), dtype=bool), scores, -np.inf)          # no looking ahead
    weights = softmax(scores)                           # each row adds up to 1
    return weights @ V, weights


# Hand-made numbers: "it" asks for a thing, and "bike" has the label "thing".
words = ["the", "bike", "broke", "it"]
K = np.array([[0, 0], [4, 0], [0, 4], [1, 0]], dtype=float)         # label: [is a thing, is an action]
Q = np.array([[0, 0], [0, 2], [2, 0], [3, 0]], dtype=float)         # what each word is looking for
out, weights = attention(Q, K, V=K)
for word, row in zip(words, weights, strict=True):
    print(f"{word:6}", row.round(2))
print("causal, 2nd word:", attention(Q, K, K, causal=True)[1][1].round(2))
```

```text
the    [0.25 0.25 0.25 0.25]
bike   [0.   0.   0.99 0.  ]
broke  [0.   0.98 0.   0.01]
it     [0. 1. 0. 0.]
causal, 2nd word: [0.5 0.5 0.  0. ]
```

Step by step:

1. **Scores**: compare each query with each key (a dot product, like in vector search).
2. **Divide by the square root of the size.** Long lists give big scores, and then one token would take everything.
3. **Softmax** turns scores into shares that add up to 1.
4. **Mix** the values with these shares.

In the output, "it" gives all its attention to "bike". "the" looks for nothing special, so it looks at all four equally. **These numbers are made by hand** so you can follow them. In a real model, Q, K and V come from learned matrices, and the patterns are rarely so tidy.

**No looking ahead.** A model that predicts the next token must not see it. So all later positions get a score of minus infinity, which softmax turns into 0. That's **causal** attention: the second word mixes only the first two.

## The transformer

One block of a language model:

```text
tokens -> embeddings + positions
       -> [ attention (look at the others)  ->  small network (think about it alone) ]   * 12 to 100 times
       -> a score for each token in the vocabulary -> softmax -> pick the next token
```

- **Many heads**: several attentions side by side. One may follow grammar, another names.
- **Shortcuts** (residual connections): each part **adds** to what came in. That way the slopes also reach the first layers.
- **Training**: show the model text, let it guess each next token, correct billions of weights a tiny bit, and repeat for trillions of tokens. After that come instruction training and training with feedback, so the model answers and doesn't only continue.

## What this explains in your daily work

| You notice | Reason |
|---|---|
| Long prompts cost more time and money | each token looks at all earlier ones |
| Output tokens come one after the other | each new token needs the one before it |
| Prompt caching works only from the start | the stored keys and values depend on everything before them |
| The same prompt can give different answers | the last step picks from shares |
| A model can't name its source | it has weights, not documents. So: RAG |

## Common mistakes

- Using a neural network for 500 rows of a table. Begin with logistic regression or boosting.
- Forgetting to scale the inputs. The hill becomes a narrow canyon, and training jumps from side to side.
- Saying "the model understands". Say what it does: it predicts tokens from patterns, often very usefully.

## Interview questions

**1. Explain gradient descent to someone without maths.**
You walk downhill in fog: feel the slope, take a small step, repeat. The height is the error of the model, and the position is its weights.

**2. Why do we need activation functions?**
Without them, any number of layers is the same as one linear layer. The bend lets the network learn curves and combinations.

**3. Walk me through attention.**
Each token makes a query, a key and a value. Query times keys gives scores, divided by the square root of the key size. Softmax turns them into weights, and the output is the weighted mix of the values. In a text generator, later tokens are hidden.

**4. Why did transformers replace recurrent networks for language?**
They see all tokens of a training text at once, so training runs in parallel. And each token reaches any other directly, so distant words aren't forgotten on the way.

**5. Why does a doubled context cost more than double in attention?**
Each token is compared with all earlier ones, so the number of comparisons grows with the square of the length. Real systems reduce it with caching and special attention, but the trend stays.

## Predict the output

```python
import math

def softmax(xs):
    e = [math.exp(x) for x in xs]
    return [round(v / sum(e), 2) for v in e]

print(softmax([1, 1]), softmax([2, 1]), softmax([20, 10]))

w = 10.0                        # the error is w * w, so its slope is 2 * w
for step in (0.1, 0.5, 1.1):
    print(step, round(w - step * 2 * w, 1))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[0.5, 0.5] [0.73, 0.27] [1.0, 0.0]
0.1 8.0
0.5 0.0
1.1 -12.0
```

Bigger scores make softmax more extreme, and that's why attention divides them. The best weight is 0. A step of 0.1 walks there slowly, 0.5 happens to be perfect here, and 1.1 jumps over the valley and lands **higher** than before.
