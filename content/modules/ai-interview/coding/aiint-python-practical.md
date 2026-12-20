# The practical round: small tools for AI apps

## 5-minute revision card

**Key rules**

- This round asks for code you'd really ship: a retry, a limiter, a search, a chunker.
- Pass in **time, sleep and randomness**. Then it can be tested without waiting.
- Ask about the edges first: empty input, zero, the last attempt, the last chunk.
- Say what your version doesn't do: several servers, threads, huge data.
- Two tests written without being asked say more than ten lines of talk.

**3 gotchas**

- A retry that sleeps after the last attempt, or hides the error.
- Cosine similarity with a zero vector: 0 / 0 gives `nan`, and `nan` ruins the sorting.
- A chunker whose last piece only repeats the overlap.

**3 interview one-liners**

- *What does `functools.wraps` do?* It copies the name and the docs, so logs show `ask_model` and not `wrapper`.
- *Token bucket or fixed window?* A fixed window allows double the limit at its border. A bucket doesn't.
- *Why normalise vectors once?* Then similarity is one matrix product, and NumPy does it without a Python loop.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

A **trial day in a workshop**. Nobody asks you to invent a new machine. You get a tool with a loose handle, and they watch: do you look at it from all sides, do you use what's on the wall, do you try it before you hand it back?

## 1. The retry decorator

Three levels, and people get lost in them:

```text
retry(attempts=3)        takes the settings, returns a decorator
decorator(fn)            takes the function, returns the wrapper
wrapper(*args)           takes the arguments, does the work
```

Questions to ask first: which errors? How long to wait? What after the last attempt? In the last round the error must come **out** with `raise`, so the caller knows. Then say what real life adds: jitter, `Retry-After`, a limit for the total time, and no retry for an action that must not happen twice.

## 2. The token bucket

Don't start a timer. Remember the number of tokens and **when you last looked**, and calculate the refill when somebody asks:

```text
tokens = min(size, tokens + seconds since last time * rate)
```

`min` is the part people forget: without it, a quiet night would allow a huge burst in the morning.

## 3. Top-k cosine

```text
similarity = (a . b) / (|a| * |b|)
all rows at once:  matrix @ query  /  (lengths of the rows * length of the query)
```

`np.argsort(-scores)[:k]` sorts everything. For a million rows `np.argpartition` finds the k best without full sorting. Say it, and write the simple one first.

## 4. The chunker

With `size` 3 and `overlap` 1, each chunk starts `size - overlap` = 2 words after the one before. Stop when the rest is only overlap. That's why the loop runs to `len(words) - overlap`.

And if `overlap >= size`, the step is zero or negative. `range` with step 0 fails, and a `while` loop would never end. So check it and say it clearly.

## Worked example: make it testable

The first version that most people write:

```python
# slow_test.py: works, and each test takes seconds
import time

def wait_and_try(fn):
    try:
        return fn()
    except TimeoutError:
        time.sleep(2)
        return fn()
```

Change one thing: `sleep=time.sleep` as a parameter. The test passes `waits.append`, takes no time, and **sees how long it would have waited**. The same for the clock in the bucket. If you do this without being asked, you've shown more than with the algorithm.

## Other tasks in this round

Practise each one for 25 minutes, from an empty file:

- Read a stream of SSE lines and return the text. Handle a line that's cut in the middle.
- Run 50 calls with at most 5 at a time, and keep the order of the results.
- Parse JSON from a model reply that has text around it. Then say why structured output is better.
- Keep a conversation under a token limit: always keep the system prompt and the last messages.
- Merge two ranked lists with reciprocal rank fusion.

You've built all of them in this course. Look at your own repositories before the interview.

## If you may use an AI assistant in the interview

Some companies allow it. Then they look at how you **check**: you give a clear task, you read the result, you test the edges, and you throw away what you can't explain. If nothing was said, ask before you use one.

## Common mistakes

- `except Exception` in the retry. It also catches your typo, and tries it three times.
- A global variable for the bucket. Two users share it, and tests disturb each other.
- Showing off with one line that nobody can read.

## Interview questions

**1. Your retry wraps a call that sends an e-mail. Problem?**
Yes. After a timeout it may have been sent already. I need an idempotency key, or I don't retry.

**2. Your limiter runs on four servers.**
Each has its own bucket, so the user gets four times the limit. I'd keep the state in Redis and update it in one atomic step.

**3. How do you test code that depends on time?**
I pass a clock in. In the test it's a list with one number that I change.

**4. Ten million vectors. Does your search still work?**
It's right but slow, and at 1,000 numbers each it needs 40 GB. Then I use an approximate index such as HNSW, and measure the recall against this exact version.

**5. How would you choose the chunk size?**
Not by feeling. I take questions with known answers, try some sizes, and compare recall@k and the length of the prompts.

## Predict the output

```python
import functools

def shout(fn):
    @functools.wraps(fn)
    def wrapper(*args):
        return fn(*args).upper()
    return wrapper

@shout
def greet(name):
    return "hi " + name

print(greet("ana"), greet.__name__)

words, size, overlap = list("abcdefg"), 3, 1
print(["".join(words[i:i + size]) for i in range(0, len(words) - overlap, size - overlap)])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
HI ANA greet
['abc', 'cde', 'efg']
```

Without `wraps` the name would be `wrapper`. With `range(0, len(words), 2)` there would be a fourth chunk, `g`, that's already in the third.
