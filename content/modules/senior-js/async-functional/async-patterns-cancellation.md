# Async patterns and cancellation

## 5-minute revision card

**Key rules**

- Independent work runs in parallel; dependent work in sequence.
- Unbounded parallelism is a bug: limit concurrency.
- Promises cannot be cancelled; operations are cancelled with signals.
- Retry only idempotent operations, with backoff.
- For "latest wins", ignore or abort stale work.

**3 gotchas**

- `Promise.all` rejects early but the other work keeps running.
- `await` in a loop silently serialises.
- An abort listener that is never removed leaks.

**3 interview one-liners**

- *How do you cancel a fetch?* Pass an AbortController signal and call abort.
- *How do you limit concurrency?* Start N workers that each pull the next item.
- *What fixes out-of-order responses?* Abort the previous request or check a request id.

---

**Track:** Senior · **Level:** CORE. The difference between code that works on a laptop and code that survives load.

## Mental model

Think of a **restaurant pass**: orders (promises) are in flight, a limited number of cooks (concurrency), a timer on each dish (timeouts), and a waiter who can shout "cancel table four" (abort signal). Shouting only works if the cook is listening.

## Shapes of concurrency

```js
const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
(async () => {
  const [a, b] = await Promise.all([wait(20, 'a'), wait(10, 'b')]);
  console.log(a, b);
})();
// output:
//   a b
```

## A concurrency pool

```js
async function pool(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}
pool([3, 1, 2], 2, async (n) => n * 10).then((r) => console.log(r.join()));
// output:
//   30,10,20
```

Results keep input order because each worker writes at its item's index.

## Cancellation

```js
const controller = new AbortController();
const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const id = setTimeout(done, ms);
    function done() { signal.removeEventListener('abort', cancel); resolve('woke'); }
    function cancel() { clearTimeout(id); reject(signal.reason); }
    signal.addEventListener('abort', cancel, { once: true });
  });
sleep(1000, controller.signal).catch((e) => console.log(e.message));
controller.abort(new Error('user left'));
// output:
//   user left
```

`AbortSignal.timeout(ms)` creates a signal that aborts itself; `AbortSignal.any([a, b])` combines signals.

## Retry with backoff

Delay grows as `base * 2 ** attempt`, plus random **jitter** so many clients do not retry together. Cap both attempts and delay.

## Deduplication

Share one in-flight promise per key so ten callers cause one request; delete the entry when it settles.

## Common mistakes

- - `items.map(async ...)` over thousands of items with no limit.
- - Retrying a payment without an idempotency key.
- - Ignoring the signal inside long loops.
- - Treating an AbortError as a real failure in the UI.
- - Caching a rejected promise for ever.

## Interview questions

**1. How would you fetch 1000 URLs without overwhelming the server?**
A worker pool with a fixed concurrency, retries with backoff for transient errors, a timeout per request, and collection of both results and failures.

**2. Can you cancel a promise?**
Not the promise itself. You pass a signal to the underlying operation, which stops and rejects; consumers may also simply ignore the result.

**3. How do you handle a search box that fires many requests?**
Debounce input, abort the previous request, and only apply the response that matches the latest query.

**4. What is jitter?**
Randomness added to retry delays to avoid synchronised retry storms.

**5. What happens to the other promises when Promise.all rejects?**
They continue; their results are ignored and later rejections are already handled by all, so side effects still happen.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = Promise.all([Promise.resolve(1), Promise.reject(new Error('x'))]);
const b = Promise.allSettled([Promise.reject(new Error('y'))]);
a.catch((e) => console.log('all', e.message));
b.then((r) => console.log('settled', r[0].status));
console.log('sync');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
sync
all x
settled rejected
```

Both handlers are asynchronous. The combinators settle in the order they were created here, after the synchronous log.
