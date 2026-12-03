# Callbacks and callback hell

Before promises existed, all asynchronous JavaScript used **callbacks**: "here's a function, call it when you're done".
They still power event listeners, timers and many Node APIs, so you need to understand them, and their problems.

## Mental model

A callback is like **leaving your phone number** at a busy shop: "call me when my order is ready". You carry on with your day;
the shop calls you later. The catch is **trust**: you've handed control to the shop. It might call twice, never call,
or call about the wrong order, and you can't stop it. Chain several of these ("when the order's ready, call the courier, and when
the courier arrives, call the bank...") and the instructions nest deeper and deeper: **callback hell**.

## A synchronous callback

```js
[1, 2, 3].forEach((n) => console.log(n));   // forEach calls your function right away
```

## An asynchronous callback

```js
console.log('ordering');
setTimeout(() => console.log('order ready'), 1000);   // called later
console.log('doing other things');
// ordering, doing other things, order ready
```

Event listeners are callbacks too: `button.addEventListener('click', handleClick)`.

## Node's error-first callbacks

Node's older APIs pass an **error as the first argument**:

```js
import fs from 'node:fs';

fs.readFile('notes.txt', 'utf8', (err, data) => {
  if (err) {
    console.error('Could not read:', err.message);
    return;
  }
  console.log(data);
});
```

Always check `err` first. Forgetting it means silently ignoring failures.

## Callback hell (the pyramid of doom)

Each step depends on the one before, so each goes inside the previous callback:

```js
getUser(1, (err, user) => {
  if (err) return handle(err);
  getOrders(user.id, (err, orders) => {
    if (err) return handle(err);
    getPayment(orders[0].id, (err, payment) => {
      if (err) return handle(err);
      sendReceipt(payment, (err) => {
        if (err) return handle(err);
        console.log('done');
      });
    });
  });
});
```

Problems:

1. **Readability:** the code grows sideways and is hard to follow.
2. **Error handling** is repeated at every level, and easy to forget.
3. **Inversion of control:** you trust each function to call your callback exactly once, with the right arguments.
   A buggy library might call it twice (charging a card twice!) or never.

## The way out

- **Name the steps** as separate functions to flatten the pyramid (it helps a little).
- **Promises** (next lesson) give you back control: a promise settles **once**, and you attach what happens next.
- **async/await** (after that) makes async code read like normal top-to-bottom code.

Node ships promise versions of its APIs: `import fs from 'node:fs/promises'`.

## Common mistakes

- **Expecting code after an async call to wait for it.** It doesn't; put dependent code in the callback.
- **Ignoring the `err` argument** in error-first callbacks.
- **Forgetting `return` after handling an error**, so the code carries on with bad data.
- **Calling the callback twice** in your own async function (on both the error path and the success path).
- **Calling the function instead of passing it:** `setTimeout(sayHi(), 1000)` runs `sayHi` immediately. Pass `sayHi`.

## Interview questions

**1. What is a callback function?**
A function passed as an argument to another function, to be called by it, either right away (`forEach`) or later (timers, events, I/O).

**2. What is callback hell?**
Deeply nested callbacks for dependent async steps, which make code hard to read, maintain and handle errors in.

**3. What is inversion of control?**
Handing your continuation to someone else's code and trusting it to call your callback correctly: once, at the right time, with the right data.

**4. What is an error-first callback?**
Node's convention where the callback's first parameter is an error (or `null`) and the result comes after it.

**5. How do you avoid callback hell?**
Use named functions, and better, promises and `async`/`await`.

## Key points

- A callback is a function passed to be called later (or now).
- Node's convention: `(err, result) => {}`. Check `err` first.
- Nesting dependent callbacks creates callback hell.
- The deeper problem is **inversion of control**: you trust others to call you correctly.
- Promises and async/await solve both.
