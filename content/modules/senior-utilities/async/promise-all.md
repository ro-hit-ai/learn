# Promise.all

## 5-minute revision card

**Key rules**

- Results are in input order.
- The first rejection rejects the result.
- Wrap each item with `Promise.resolve`.
- An empty input fulfils with an empty array.
- Accept any iterable.

**3 gotchas**

- Pushing results as they arrive loses order.
- `results.length` is not a completion counter.
- Other operations continue after a rejection.

**3 interview one-liners**

- *How know when done?* Count remaining items.
- *Why Promise.resolve?* To accept plain values and thenables.
- *Is anything cancelled?* No.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **roll call**: each person has a numbered seat. The register closes when every seat is ticked, or immediately if anyone reports an emergency.

## The counter

```js
const out = [];
out[2] = 'c';
console.log(out.length);   // -> 3
```

Length says nothing about how many have arrived, so keep a separate `remaining` counter.

## Order

```js
const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
Promise.all([wait(20, 'slow'), wait(1, 'fast'), 'plain']).then((r) => console.log(r.join()));
// output:
//   slow,fast,plain
```

## Common mistakes

- - Using `await` in a loop, which also hides later rejections.
- - Forgetting empty input.
- - Relying on array length.
- - Not accepting iterables.
- - Calling then on non-promises.

## Interview questions

**1. Implement Promise.all.**
Convert the iterable to an array, return a new promise, resolve each item, store by index, count down and resolve at zero, and reject on the first failure.

**2. What if the input is empty?**
Resolve with an empty array.

**3. Why not await sequentially?**
The first slow item would delay noticing a later rejection, and unhandled rejections can appear.

**4. How would you add cancellation?**
Pass an AbortSignal to the operations and abort the rest on first failure.

**5. Difference from allSettled?**
all fails fast; allSettled waits for everything and reports statuses.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const log = (x) => console.log(x);
Promise.all([1, 2]).then((r) => log(r.length));
Promise.all([]).then((r) => log('empty ' + r.length));
log('sync');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
sync
empty 0
2
```

Both are asynchronous. The empty one is already fulfilled when `then` is attached, while the other must first resolve its items.
