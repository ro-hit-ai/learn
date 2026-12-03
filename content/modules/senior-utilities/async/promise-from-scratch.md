# A Promise from scratch

## 5-minute revision card

**Key rules**

- A promise settles once.
- Callbacks always run asynchronously, as microtasks.
- `then` returns a new promise.
- Resolving with a thenable adopts its outcome.
- An exception in the executor or a callback rejects.

**3 gotchas**

- Calling callbacks synchronously when already settled breaks ordering.
- Resolving a promise with itself must reject.
- A hostile thenable may call both callbacks.

**3 interview one-liners**

- *Why microtasks?* So code after then always runs first.
- *What is a thenable?* Any object with a then method.
- *resolve vs fulfil?* Resolving may adopt another promise; fulfilling gives the final value.

---

**Track:** Senior · **Level:** CORE. Build it once and the whole behaviour of promises stops being mysterious.

## Mental model

A **sealed envelope with a waiting list**. People add their names (then) before or after it is opened. Opening happens once; everyone on the list is called back later, never in the middle of what they are doing.

## Parts

```text
state: pending -> fulfilled | rejected (once)
value
queue of jobs waiting for settlement
```

## Asynchrony is part of the contract

```js
const p = Promise.resolve(1);
p.then(() => console.log('callback'));
console.log('after then');
// output:
//   after then
//   callback
```

## Adoption

```js
const thenable = { then(resolve) { resolve('from thenable'); } };
Promise.resolve(thenable).then((v) => console.log(v));
// output:
//   from thenable
```

The resolve step must: reject on self-resolution; read `then` once; if it is a function, call it in a microtask with callbacks that act only the first time; otherwise fulfil.

## then

Create a new promise. The job picks the right callback. If it is not a function, pass the outcome through; otherwise resolve with its result, or reject if it throws.

## Common mistakes

- - Storing only one callback.
- - Running callbacks synchronously.
- - Not returning a new promise from then.
- - Ignoring thenables.
- - Allowing a second settlement after adoption started.

## Interview questions

**1. What are the essential rules of a promise implementation?**
One-time settlement, asynchronous callbacks in registration order, then returning a new promise resolved from the callback, and the resolution procedure for thenables.

**2. Why must callbacks be asynchronous even if already settled?**
Consistent ordering; otherwise behaviour depends on timing.

**3. How do you handle a thenable that calls resolve and reject?**
Guard with a flag so only the first call counts.

**4. What does catch do?**
It is then with only a rejection handler.

**5. What is an unhandled rejection?**
A rejected promise with no rejection handler attached by the time the runtime checks.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const p = new Promise((resolve) => {
  resolve(Promise.resolve('inner'));
  resolve('second');
});
p.then((v) => console.log(v));
console.log('sync');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
sync
inner
```

The first resolve locks the promise to the inner one; the second call is ignored.
