# System design: caches and limits for LLM apps

## 5-minute revision card

**Key rules**

- Three caches: **exact** (same input), **prompt** (same start, at the provider), **semantic** (similar meaning).
- The key must contain everything that changes the answer: tenant, model, prompt version, input, rights.
- Prompt caching: stable things first, changing things last.
- Limits on several levels: user, team, whole app. Count **tokens**, not only requests.
- A full system says no early and politely. A long queue only hides the problem.

**3 gotchas**

- A semantic cache that gives the price of a city bike for a cargo bike.
- The date at the top of the prompt. Nothing after it can be cached.
- All entries expire at the same second, and the model gets all requests at once.

**3 interview one-liners**

- *Which cache first?* Prompt caching: it can't give a wrong answer. Then exact. Semantic only with measurements.
- *What's a good hit rate?* One that saves more than wrong hits cost. Measure both.
- *Queue or reject?* A short queue for small peaks, then 503 with `Retry-After`.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

A **coffee bar at the station**. The exact cache: the same order as the person before, already in the cup. The prompt cache: the machine is warm and the milk is ready, but each coffee is made fresh. The semantic cache: "you look like a cappuccino person". Fast, and sometimes very wrong. And the limit is the rope in front of the door: better a clear "ten minutes" than a crowd that nobody can serve.

## Three caches

| | Exact | Prompt (provider) | Semantic |
|---|---|---|---|
| Same if | every byte is the same | the start is the same | the meaning is similar |
| Saves | the whole call | a part of the input cost, and time | the whole call |
| Can be wrong? | only if it's old or the key is too small | no | **yes** |
| Good for | repeated jobs, buttons, tests | long system prompts, documents, chats, agents | public questions with few variants |

### What the numbers say

Prompt caching at a provider where writing costs 1.25 and reading 0.1 of a normal token (check yours, they differ, also in how long an entry lives):

```text
10,000 tokens, 100 requests:   normal 1,000,000     cached 12,500 + 99 * 1,000 = 111,500
                                                     -> 89% less for this part
```

With one request only, it costs 25% more. So it pays when the next request comes soon.

### The threshold of a semantic cache

Take 500 pairs of real questions, and let people mark: is the same answer right? Then try limits:

```text
limit 0.80: many hits, 20% of them wrong
limit 0.90: fewer hits, 3% wrong
limit 0.95: few hits, 0% wrong
```

The team decides which share of wrong answers is fine. For opening hours perhaps 1%. For prices, medicine or anything personal: don't use this cache.

## Worked example: "Our chat gets 1,000 requests per second. Make it cheaper and safe."

**1. Questions.** How many are the same? (Look at the logs: 30% of first questions are one of 50.) Personal? (After login, yes.) How old may an answer be? (Ten minutes.)

**2. Levels, from the outside in.**

```text
request -> limit for the user -> exact cache (public questions only) -> prompt with a cached start
        -> limit for tokens per minute -> provider
```

**3. The key.**

```text
hash(tenant, model, prompt version, language, rights, question without spaces at the ends)
```

A new prompt version makes old entries useless by itself. Nobody has to empty the cache.

**4. Expiry.** Ten minutes plus or minus a random minute, so not everything ends together. If an entry is missing and 200 people ask at once, **one** calls the model and the others wait for its result.

**5. Limits.** The provider allows, say, 2 million tokens per minute. Plan with 80% of it. Split it: the live chat first, batch jobs get what's left. For each user a token bucket, so a script can't take everything.

**6. Too much anyway.** First turn off the extras (long answers, the reranker), then use a smaller model, then say no with a time. In this order, decided before, and with a switch.

**7. Measure.** Hit rate and money saved for each cache, wrong hits from samples, share of 429 and 503, waiting time. If nobody looks at wrong hits, the semantic cache has an unknown error rate.

## Limits on many servers

A counter in each process gives each user n times the limit. So the counter is in a shared store such as Redis, and "look and take" is **one** step, for example a small script in the store. Otherwise two servers both see the last token.

And if the store is down? For a public chat: go on with a small local limit. For something that costs real money each time: stop. Say which one, and why.

## Common mistakes

- Caching answers with personal data under a key without the user.
- Caching errors and refusals, so a short problem lasts ten minutes.
- "We cache everything", without knowing how often questions repeat.
- A queue without a limit. After a minute, all answers come for people who already left.

## Interview questions

**1. How do you get a high hit rate with prompt caching?**
Tools and system prompt first and always in the same bytes, then documents, then the conversation, and the new question last. No time or id at the top. I check the cached tokens in the usage of each reply.

**2. When is a semantic cache a bad idea?**
When small differences change the answer: numbers, names, dates, "not". Or if answers are personal. Then a wrong hit is worse than a call.

**3. How do you empty the cache when a price changes?**
I'd rather change the key: a version of the data in it. Deleting by hand gets forgotten. The expiry time is the safety net.

**4. Requests or tokens per minute?**
Both. Requests protect my servers. Tokens protect the budget and the provider's limit. I count the estimate first and correct it later.

**5. What's a cache stampede?**
A popular entry expires, and hundreds of requests calculate it at the same time. One calculates and the others wait, and expiry times get a random part.

## Predict the output

```python
def cached(n, write=1.25, read=0.1):
    return round(write + (n - 1) * read, 2)

print([(n, cached(n)) for n in (1, 2, 10)])

servers, limit = 4, 10
print("a user can send", servers * limit, "instead of", limit)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
[(1, 1.25), (2, 1.35), (10, 2.15)]
a user can send 40 instead of 10
```

With the second request it's already cheaper: 1.35 against 2. And four servers with their own counters give four times the limit.
