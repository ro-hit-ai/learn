# Retry with backoff

## 5-minute revision card

**Key rules**

- Retry only transient failures.
- Retry only idempotent operations, or use idempotency keys.
- Grow the delay exponentially and cap it.
- Add jitter.
- Bound attempts and total time.

**3 gotchas**

- Retrying a 400 will never help.
- Layered retries multiply load.
- Sleeping after the final attempt wastes time.

**3 interview one-liners**

- *retries 3 means?* Up to four attempts.
- *Why jitter?* To spread out simultaneous retries.
- *Respect what header?* Retry-After.

---

**Track:** Senior · **Level:** CORE. Easy to write, easy to write dangerously.

## Mental model

Knocking on a **busy neighbour's door**: wait a little, then longer, then longer still, at slightly random times so the whole street is not knocking at once, and give up eventually.

## Delays

```js
const delay = (attempt, base = 100, max = 1000) => Math.min(max, base * 2 ** attempt);
console.log([0, 1, 2, 3, 4].map((a) => delay(a)).join());  // -> 100,200,400,800,1000
```

## Full jitter

Pick a random delay between 0 and the exponential value.

## The loop

```text
for attempt = 0..retries
  try fn -> return
  catch: if last attempt or not retryable -> throw
         sleep(delay(attempt))
```

## Retry storms

If a service, its client and a proxy each retry three times, one failure becomes up to 64 calls. Retry at one layer and add a circuit breaker.

## Common mistakes

- - Retrying everything.
- - No maximum.
- - Fixed delays.
- - Losing the original error.
- - Non-idempotent writes retried blindly.

## Interview questions

**1. Implement retry with backoff.**
Loop over attempts, return on success, rethrow when attempts are exhausted or the error is not retryable, otherwise wait base times factor to the attempt, with jitter and a cap.

**2. Which HTTP statuses would you retry?**
Typically 408, 429, 502, 503 and 504, honouring Retry-After; not most 4xx.

**3. What is idempotency and why here?**
Repeating has the same effect as once; without it a retry can duplicate a payment.

**4. What is a circuit breaker?**
After repeated failures it stops calling for a while and fails fast, then probes recovery.

**5. How make retries cancellable?**
Accept an AbortSignal that interrupts the sleep and the operation.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
async function retry(fn, n) {
  for (let i = 0; ; i++) {
    try { return await fn(i); }
    catch (e) { console.log('fail', i); if (i >= n) throw e; }
  }
}
retry(async (i) => { if (i < 5) throw new Error('x'); return 'ok'; }, 2)
  .catch(() => console.log('gave up'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
fail 0
fail 1
fail 2
gave up
```

`n = 2` retries means three attempts in total.
