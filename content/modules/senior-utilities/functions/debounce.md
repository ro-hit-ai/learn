# Debounce (leading and trailing)

## 5-minute revision card

**Key rules**

- Debounce runs after calls have stopped for `wait` ms.
- Every call restarts the timer.
- Trailing uses the latest arguments and `this`.
- Leading fires on the first call of a burst.
- Expose `cancel` so owners can clean up.

**3 gotchas**

- Creating the debounced function on every render defeats it.
- Using an arrow for the wrapper loses `this`.
- With leading and trailing, a single call must not fire twice.

**3 interview one-liners**

- *Debounce vs throttle?* Debounce waits for silence; throttle limits the rate.
- *Typical use?* Search input, autosave and resize end.
- *Why cancel?* So pending work does not run after the owner is gone.

---

**Track:** Senior · **Level:** CORE. The most asked utility question. Interviewers add edges one at a time.

## Mental model

A **lift door**: every new person walking in restarts the close timer. The lift leaves only after nobody has arrived for a while (trailing). A leading edge is a doorman who also greets the very first person immediately.

## Timeline

```text
calls      x x x         x
wait       |--|--|-----|  |-----|
trailing               ^        ^
leading    ^              ^
```

## The core

```js
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}
const log = debounce((v) => console.log(v), 10);
log('a'); log('b'); log('c');
// output:
//   c
```

## Adding the leading edge

Track whether a burst is already running (`timer !== null`). Fire immediately only when it is not. For the trailing edge, remember the latest call that has **not** yet been run, so a single leading call does not repeat.

## cancel and flush

`cancel` clears the timer and forgets pending arguments. `flush` runs the pending call now. Autosave uses `flush` when the page is leaving.

## In React

Keep one instance with `useRef` or `useMemo`, and cancel it in the effect cleanup.

## Common mistakes

- - Not clearing the previous timer.
- - Capturing the first arguments instead of the latest.
- - Losing `this` by calling `fn(...args)`.
- - Firing both edges for a single call.
- - Never cancelling on unmount.

## Interview questions

**1. Implement debounce.**
Keep a timer in a closure; each call clears it and starts a new one that invokes the function with the latest arguments and this.

**2. How do leading and trailing interact?**
Leading runs at the start of a burst; trailing runs after silence only if there was a call not already executed by the leading edge.

**3. How would you add a maximum wait?**
Track when the burst began and force an invocation once the elapsed time reaches maxWait, which makes it behave like throttle under constant input.

**4. How do you test it?**
With fake timers or short real delays, asserting call counts before and after the wait.

**5. Can debounce return the result of fn?**
Not synchronously; return a promise that resolves when the debounced invocation runs, and decide what superseded callers receive.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
function debounce(fn, wait) {
  let t;
  return (x) => { clearTimeout(t); t = setTimeout(() => fn(x), wait); };
}
const d = debounce((x) => console.log('run', x), 20);
d(1);
setTimeout(() => d(2), 5);
setTimeout(() => d(3), 60);
console.log('start');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
start
run 2
run 3
```

The call at 5ms cancels the first timer, so only 2 runs; 3 arrives after the quiet period and runs on its own.
