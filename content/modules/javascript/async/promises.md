# Promises: creating, chaining and error handling

A **promise** is an object representing a value that isn't ready yet: the result of a request, a file read, a timer.
Promises replaced callback hell and are the foundation of `async`/`await` and `fetch`.

## Mental model

A promise is the **order token** a restaurant gives you. Right now it's **pending**. Later it becomes either
**fulfilled** (your food: the value) or **rejected** (sorry, sold out: the error), and once settled it **never changes again**.
Instead of giving the restaurant your phone number (a callback), *you* hold the token and decide what happens when it's ready
with `.then()`. That gives control back to you.

## States

| State | Meaning |
|---|---|
| `pending` | not done yet |
| `fulfilled` | done, has a value |
| `rejected` | failed, has a reason (an error) |

A promise settles **once**. Calling `resolve` a second time does nothing.

## Consuming a promise

```js
fetch('https://api.github.com/users/octocat')        // a promise of a Response
  .then((res) => res.json())                          // a promise of the parsed JSON
  .then((user) => console.log(user.name))
  .catch((err) => console.error('Failed:', err.message))
  .finally(() => console.log('done, success or not'));
```

## Creating a promise

```js
function wait(ms) {
  return new Promise((resolve, reject) => {
    if (ms < 0) {
      reject(new Error('ms must be positive'));
      return;
    }
    setTimeout(() => resolve(`waited ${ms}ms`), ms);
  });
}

wait(500).then(console.log);   // "waited 500ms"
```

The function passed to `new Promise` (the **executor**) runs **immediately**. Call `resolve(value)` on success and
`reject(error)` on failure. Always reject with an `Error` object, so you get a stack trace.

Shortcuts: `Promise.resolve(42)` and `Promise.reject(new Error('no'))`.

## Chaining

`.then()` **returns a new promise**. Whatever you return from the callback becomes the next value; if you return a
promise, the chain waits for it.

```js
getUser(1)
  .then((user) => getOrders(user.id))   // return the next promise!
  .then((orders) => getPayment(orders[0].id))
  .then((payment) => console.log(payment))
  .catch(handleError);                  // one catch for the whole chain
```

Compare that to the callback pyramid: flat, readable, one error handler.

## Error handling

- A rejection (or an error **thrown** inside any `.then`) skips the remaining `.then`s and jumps to the next `.catch`.
- `.catch` can recover: return a value and the chain continues as fulfilled.
- `.finally` runs either way (hide a loading spinner here).
- A rejected promise with no `.catch` produces an **"Uncaught (in promise)"** error; in Node it can crash the process.

```js
Promise.resolve(1)
  .then(() => { throw new Error('boom'); })
  .then(() => console.log('skipped'))
  .catch((e) => { console.log('caught', e.message); return 'recovered'; })
  .then((v) => console.log(v));   // "recovered"
```

## Promise callbacks are microtasks

`.then` callbacks always run **asynchronously**, after the current code finishes, even when the promise is already resolved.

## Common mistakes

- **Forgetting to `return`** inside `.then`. The next `.then` gets `undefined` and doesn't wait.
- **Nesting `.then` inside `.then`** ("promise hell"). Return the promise and chain instead.
- **No `.catch`**, giving unhandled rejections.
- **Rejecting with a string** instead of an `Error`.
- **Wrapping something that already returns a promise in `new Promise`** (the "promise constructor anti-pattern"). Just return it.

## Interview questions

**1. What is a promise?**
An object representing the eventual result of an async operation, in one of three states: pending, fulfilled or rejected. It settles once.

**2. How do you create a promise?**
`new Promise((resolve, reject) => { ... })`: call `resolve(value)` on success and `reject(error)` on failure.

**3. What does `.then()` return?**
A new promise, resolved with the callback's return value (or following a returned promise). That's what makes chaining possible.

**4. How does error handling work in a promise chain?**
A rejection or thrown error skips to the next `.catch`; `.catch` can recover by returning a value; `.finally` always runs.

**5. How do promises fix callback hell and inversion of control?**
Chains are flat with one error handler, and you keep control: a promise settles exactly once and you attach the continuation yourself.

## Key points

- A promise is pending, then fulfilled or rejected, once.
- Consume with `.then`, `.catch`, `.finally`; create with `new Promise((resolve, reject) => ...)`.
- `.then` returns a new promise: **always return** to keep chaining.
- One `.catch` at the end handles errors from the whole chain.
- Promise callbacks are microtasks.
