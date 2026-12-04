# Rate limiting algorithms

## 5-minute revision card

**Key rules**

- Choose the key: user, API key, IP or a mix.
- Token bucket allows bursts at a steady average.
- Sliding windows are smoother than fixed ones.
- Answer 429 with Retry-After.
- Share counters when there are many servers.

**3 gotchas**

- Fixed windows allow double the rate at a boundary.
- Many users behind one IP address.
- Read then write on a shared counter is a race.

**3 interview one-liners**

- *Token vs leaky bucket?* Bursts allowed versus a constant outflow.
- *Fail open or closed?* Allow or block when the limiter is down; decide per endpoint.
- *Why Retry-After?* To tell good clients when to try again.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **token bucket** is a jar of tickets refilled at a steady rate. Each request takes one. A full jar permits a short burst; an empty jar means wait.

## Four algorithms

```text
fixed window    |■■■■■|■■■■■|     count per clock window
sliding log     keep every timestamp, exact but memory heavy
sliding counter weighted mix of this and the previous window
token bucket    refill r per second, capacity b
```

## The boundary problem

```js
const hits = [59, 59.5, 60.1, 60.5];
const fixed = hits.map((t) => Math.floor(t / 60));
console.log(fixed.join());   // -> 0,0,1,1
```

With a limit of 2 per minute, all four pass within 1.5 seconds.

## Sliding counter

```js
const estimate = (prev, curr, into, size) => prev * (1 - into / size) + curr;
console.log(estimate(100, 20, 15, 60));   // -> 95
```

## Many servers

```text
app 1 --\
app 2 ----> shared store: atomic increment with expiry (or a script)
app 3 --/
```

Local limits per server are cheap but inexact. A shared store is exact but adds a call and a dependency.

## Where

At the edge or gateway for abuse, in the application for business rules (for example five login attempts per account).

## Common mistakes

- - Only limiting by IP.
- - Non-atomic counters.
- - No expiry, so memory grows.
- - Same limit for cheap and expensive endpoints.
- - Silent drops that clients retry immediately.

## Interview questions

**1. Which algorithm would you use for a public API?**
Token bucket: simple state, allows reasonable bursts and enforces a long-run rate.

**2. How do you implement it with little memory?**
Store token count and last refill time; compute refill lazily on each request.

**3. How do you limit across servers?**
Atomic operations in a shared store, or per-node quotas that are periodically rebalanced.

**4. What should clients do on 429?**
Wait for Retry-After and back off with jitter.

**5. How do you protect login?**
Limits by account and by address, increasing delays and monitoring, without letting attackers lock victims out easily.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let tokens = 2;
const take = () => (tokens > 0 ? (tokens--, 'ok') : 'no');
console.log(take(), take(), take());
tokens = Math.min(2, tokens + 5);
console.log(tokens);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
ok ok no
2
```

The bucket empties after two; refilling never exceeds capacity.
