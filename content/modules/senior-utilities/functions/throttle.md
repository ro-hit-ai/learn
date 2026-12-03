# Throttle

## 5-minute revision card

**Key rules**

- At most one invocation per window.
- Leading fires at the start of a window.
- Trailing delivers the latest value at the end.
- A trailing call opens a new window.
- For visuals, prefer animation frames.

**3 gotchas**

- Dropping the final value leaves the UI stale.
- Comparing timestamps alone cannot deliver a trailing call.
- One shared throttle for different elements mixes their events.

**3 interview one-liners**

- *Throttle in one line?* Run now, then ignore or collect calls until the window ends.
- *Use case?* Scroll, pointer move and rate-limited telemetry.
- *Why trailing?* So the last position is never lost.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **metro that departs at fixed intervals**. The first passenger leaves at once; whoever arrives while it is away waits, and only the most recent note they pinned up is carried on the next train.

## Timeline

```text
calls    x x x x x x . . .
window   |-----|-----|-----|
runs     ^     ^     ^        (leading, then latest value at each window end)
```

## The shape

```js
function throttle(fn, wait) {
  let timer = null;
  let pending = null;
  const tick = () => {
    timer = null;
    if (pending) {
      const args = pending;
      pending = null;
      fn(...args);
      timer = setTimeout(tick, wait);
    }
  };
  return (...args) => {
    if (timer === null) {
      fn(...args);
      timer = setTimeout(tick, wait);
    } else pending = args;
  };
}
const t = throttle((v) => console.log(v), 10);
t(1); t(2); t(3);
// output:
//   1
//   3
```

## Frames

For layout work, one update per frame is the natural window: store the latest value and schedule once with `requestAnimationFrame`.

## Common mistakes

- - Confusing it with debounce.
- - Losing the trailing value.
- - Not opening a new window after a trailing run.
- - Creating the throttled function inside the event handler.
- - Heavy work even at the throttled rate.

## Interview questions

**1. Implement throttle.**
Invoke immediately if no window is open, start one; during it keep only the latest arguments and invoke them when it closes, opening another window.

**2. Throttle or debounce for infinite scroll?**
Throttle, so checks happen regularly while the user keeps scrolling.

**3. Why use requestAnimationFrame?**
It syncs with painting and runs at most once per frame.

**4. How do you test a trailing call?**
Make several calls in one window and assert the last arguments arrive after it.

**5. What is a drawback of timestamp-only throttles?**
With no timer, the final call in a burst can be silently dropped.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let last = 0;
function allow(now, wait) {
  if (now - last >= wait) { last = now; return true; }
  return false;
}
console.log([100, 150, 200, 201, 320].map((t) => allow(t, 100)).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true,false,true,false,true
```

This timestamp version allows 100, 200 and 320. The calls at 150 and 201 are dropped for good: there is no trailing edge.
