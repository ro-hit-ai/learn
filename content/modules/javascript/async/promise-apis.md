# Promise APIs: all, allSettled, race, any

Often you need several async things at once: load a user *and* their posts, call three servers and use the fastest,
try several mirrors until one works. The four `Promise` combinators handle these cases.

## Mental model

You send several friends on errands at the same time. The combinators are four ways of deciding **when you stop waiting**:

- **`all`**: "Come back when *everyone* has succeeded. If *anyone* fails, I give up immediately."
- **`allSettled`**: "Come back when everyone is back, success or not, and tell me how each one went."
- **`race`**: "Whoever comes back *first*, success or failure, decides it."
- **`any`**: "The first one to *succeed* decides it. I only give up if *everyone* fails."

## Promise.all: everything, or fail fast

```js
const [user, posts] = await Promise.all([
  fetchJson('/api/user'),
  fetchJson('/api/posts'),
]);
```

- Resolves with an **array of results in the same order** as the input (not the order they finished).
- Rejects **as soon as any** promise rejects, with that error. The other results are thrown away (the requests themselves keep running).
- Use it when you need *all* results and one failure makes the whole thing useless.

## Promise.allSettled: everything, never rejects

```js
const results = await Promise.allSettled([p1, p2, p3]);
// [
//   { status: 'fulfilled', value: ... },
//   { status: 'rejected',  reason: Error },
//   { status: 'fulfilled', value: ... },
// ]
const ok = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
```

- Waits for all to finish and **always fulfills** with a status report.
- Use it when partial success is fine (a dashboard where one widget may fail).

## Promise.race: first to settle

```js
function timeout(ms) {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('Timed out')), ms));
}
const data = await Promise.race([fetchJson('/api/slow'), timeout(5000)]);
```

- Settles like the **first promise that settles**, whether it fulfilled or rejected.
- Classic use: adding a timeout to a request.

## Promise.any: first success

```js
const fastest = await Promise.any([fetchFromMirror1(), fetchFromMirror2(), fetchFromMirror3()]);
```

- Fulfills with the **first fulfilled** value, ignoring rejections.
- Rejects only if **all** reject, with an `AggregateError` whose `.errors` lists every reason.

## Side by side

| | Waits for | Fulfills with | Rejects when |
|---|---|---|---|
| `all` | all to fulfill | array of values (input order) | the **first** rejection |
| `allSettled` | all to settle | array of `{ status, value / reason }` | never |
| `race` | the first to settle | that value | the first to settle rejected |
| `any` | the first to fulfill | that value | **all** reject (`AggregateError`) |

Empty arrays: `all([])` and `allSettled([])` fulfill with `[]` right away; `any([])` rejects; `race([])` stays pending forever.

## Sequential vs parallel

```js
// Sequential: about 2 seconds in total
const a = await wait(1000);
const b = await wait(1000);

// Parallel: about 1 second in total
const [c, d] = await Promise.all([wait(1000), wait(1000)]);
```

If two requests don't depend on each other, start them together.

## Common mistakes

- **Awaiting independent requests one by one**, which makes the page slower for no reason.
- **Using `all` when partial results are fine.** One failure throws away everything; use `allSettled`.
- **Mixing up `race` and `any`.** `race` can be won by a *failure*.
- **Thinking `all` or `race` cancel the other operations.** They don't; the work keeps running (use `AbortController` to cancel fetches).
- **Passing functions instead of promises:** `Promise.all([fetchA, fetchB])` instead of `[fetchA(), fetchB()]`.

## Interview questions

**1. What is the difference between `Promise.all` and `Promise.allSettled`?**
`all` rejects as soon as one promise rejects; `allSettled` waits for every promise and reports each one's status, never rejecting.

**2. What is the difference between `Promise.race` and `Promise.any`?**
`race` settles with the first promise to settle, even a rejection; `any` fulfills with the first success and rejects only if all fail.

**3. In what order does `Promise.all` return results?**
In the order of the input array, regardless of which finished first.

**4. What does `Promise.any` reject with?**
An `AggregateError` containing all the rejection reasons.

**5. How do you run independent async calls in parallel?**
Start them all, then wait together: `await Promise.all([callA(), callB()])`.

## Key points

- `all`: all must succeed; fails fast.
- `allSettled`: wait for all, get a report; never fails.
- `race`: first to settle wins (good for timeouts).
- `any`: first success wins; fails only if all fail.
- Run independent work in parallel; don't `await` one after another.
