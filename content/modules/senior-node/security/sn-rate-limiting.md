# Rate limiting

## 5-minute revision card

**Key rules**

- Limit by identity and by address.
- Be strictest on login and costly routes.
- Return 429 with Retry-After.
- Counters must be shared between instances.
- Configure proxy trust correctly.

**3 gotchas**

- Fixed windows allow bursts at the boundary.
- Trusting X-Forwarded-For from anyone lets clients fake their address.
- In-memory limits multiply with the number of instances.

**3 interview one-liners**

- *Token bucket?* Tokens refill steadily and allow bursts up to capacity.
- *Which status?* 429.
- *Distributed counter?* An atomic operation in a shared store such as Redis.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **tap filling a bucket of tickets**: each request takes one; save up for a short burst, but you cannot beat the tap forever.

## Algorithms

```text
fixed window   count per minute        simple, bursty at edges
sliding window weighted recent counts  smoother
token bucket   capacity + refill rate  bursts allowed, average bounded
```

## The edge problem

```js
const windowOf = (ms) => Math.floor(ms / 60000);
console.log(windowOf(59999), windowOf(60001));   // -> 0 1
```

A limit of 100 per window allows 200 within two milliseconds here.

## Refill arithmetic

```js
const refill = (tokens, elapsedMs, perSecond, capacity) => Math.min(capacity, tokens + (elapsedMs / 1000) * perSecond);
console.log(refill(0, 500, 4, 10), refill(9, 5000, 4, 10));   // -> 2 10
```

## Common mistakes

- - One global limit for everything.
- - Locking out whole offices by address only.
- - No Retry-After.
- - Unbounded map of keys.
- - Checking and incrementing non-atomically.

## Interview questions

**1. Compare fixed window and token bucket.**
Fixed window counts per interval and bursts at edges; token bucket bounds average rate while allowing controlled bursts.

**2. How rate limit across servers?**
Keep state in a shared store and update it atomically.

**3. What key do you use?**
User or API key when known, otherwise address, combined for sensitive routes.

**4. What if the limiter store is down?**
Decide per route whether to fail open or closed.

**5. Does it stop large attacks?**
No, network-level protection is needed too.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let count = 0;
const limit = 2;
async function hit() { const seen = count; await null; if (seen < limit) { count = seen + 1; return 'ok'; } return 'no'; }
Promise.all([hit(), hit(), hit(), hit()]).then((r) => console.log(r.join(), count));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
ok,ok,ok,ok 1
```

All four read the same old value before any write. Check and update must be one atomic step.
