# Promise.race and Promise.any

## 5-minute revision card

**Key rules**

- race settles like the first settled item.
- any fulfils with the first success.
- any rejects with AggregateError only if all fail.
- race of nothing stays pending.
- any of nothing rejects.

**3 gotchas**

- A fast failure wins a race.
- AggregateError errors keep input order.
- Losers keep running.

**3 interview one-liners**

- *race for what?* Timeouts.
- *any for what?* Fastest successful mirror.
- *Empty race?* Pending for ever.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**race** is a photo finish: whoever crosses first, even by falling over it. **any** is a talent search that ignores failures until nobody is left.

## Behaviour

```js
const wait = (ms, v, ok = true) => new Promise((r, j) => setTimeout(() => (ok ? r(v) : j(new Error(v))), ms));
Promise.race([wait(5, 'fail first', false), wait(20, 'ok')]).catch((e) => console.log('race', e.message));
Promise.any([wait(5, 'fail first', false), wait(20, 'ok')]).then((v) => console.log('any', v));
// output:
//   race fail first
//   any ok
```

## AggregateError

```js
Promise.any([Promise.reject(new Error('a')), Promise.reject(new Error('b'))])
  .catch((e) => console.log(e.name, e.errors.map((x) => x.message).join()));
// output:
//   AggregateError a,b
```

## Common mistakes

- - Confusing the two.
- - Collecting errors in arrival order.
- - Resolving any with an empty list.
- - Assuming losers are cancelled.
- - Leaving timeout timers running.

## Interview questions

**1. Implement race.**
Return a new promise and attach resolve and reject to every item; the first settlement wins automatically.

**2. Implement any.**
Resolve on first fulfilment; record rejections by index and reject with AggregateError when the count reaches the number of items.

**3. Why is empty race pending?**
There is nothing that could ever settle it.

**4. How build a timeout with race?**
Race the operation against a promise that rejects after a delay, then clear the timer.

**5. How cancel losers?**
With AbortController signals passed into each operation.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
Promise.race([1, 2]).then((v) => console.log(v));
Promise.any([Promise.reject(1), 'win']).then((v) => console.log(v));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
win
```

With already-available values, race takes the first in input order. any skips the rejection.
