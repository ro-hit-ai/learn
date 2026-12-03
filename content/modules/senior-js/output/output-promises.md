# Predict the output: promises and async

## 5-minute revision card

**Key rules**

- `then` returns a new promise with the callback's result.
- A thrown error skips to the next rejection handler.
- `catch` that returns normally resumes the chain.
- `finally` passes the earlier value through.
- Non-function arguments to `then` are ignored.

**3 gotchas**

- `then(value)` with a non-function passes the previous value along.
- A promise settles only once.
- `finally`'s return value is ignored unless it throws or rejects.

**3 interview one-liners**

- *What follows a catch?* A fulfilled chain, unless catch throws.
- *Does finally change the value?* No.
- *What if resolve and reject are both called?* The first wins.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A value travels down a **slide with two lanes**: success and failure. Each handler may keep it in its lane or switch it. `finally` watches both lanes without touching the luggage.

## Pass-through and recovery

```js
Promise.resolve('v')
  .then(null)
  .then('not a function')
  .finally(() => 'ignored')
  .then((x) => console.log(x))
  .then(() => { throw new Error('bad'); })
  .catch((e) => e.message + ' recovered')
  .then((x) => console.log(x));
// output:
//   v
//   bad recovered
```

## Settles once

```js
new Promise((resolve, reject) => {
  resolve('first');
  reject(new Error('second'));
  resolve('third');
}).then((v) => console.log(v));
// output:
//   first
```

## async throws

```js
async function f() { throw new Error('x'); }
const p = f();
console.log(p instanceof Promise);
p.catch((e) => console.log(e.message));
// output:
//   true
//   x
```

## Common mistakes

- - Expecting `finally` to supply the value.
- - Forgetting to return inside `then` with braces.
- - Thinking a rejection stops the whole chain for ever.
- - Passing a call result instead of a function.
- - Expecting synchronous exceptions from async functions.

## Interview questions

**1. What does then return?**
A new promise resolved by the handler's return value, or rejected if it throws.

**2. What if a handler is missing?**
The value or reason passes through to the next promise.

**3. Where does an error go after catch handles it?**
Nowhere; the chain continues fulfilled with catch's return value.

**4. How does finally differ?**
It receives no argument and keeps the previous outcome unless it throws.

**5. Why might an error never be reported?**
It was caught and swallowed, or the promise chain was not returned to a handler.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
Promise.reject(new Error('no'))
  .then(() => console.log('skipped'), (e) => { console.log(e.message); return 1; })
  .finally(() => { console.log('finally'); return 99; })
  .then((v) => console.log(v));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
no
finally
1
```

The second argument of `then` handles the rejection and returns 1; `finally` cannot replace that value.
