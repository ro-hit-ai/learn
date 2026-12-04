# Profiling and performance debugging

## 5-minute revision card

**Key rules**

- Reproduce, measure, change one thing, measure again.
- Profile a production build for timings.
- Move state down or content up before memoising.
- Look for long tasks as well as render counts.
- A render is not a DOM update.

**3 gotchas**

- Judging speed from development mode.
- Strict Mode doubling renders.
- Memoising a component whose props change every time.

**3 interview one-liners**

- *Why did this render?* Its state, context or parent changed.
- *State colocation?* Keep state close to where it is used.
- *Children as props?* Elements created above do not re-render when the wrapper's state changes.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **doctor before surgery**: symptoms, measurements, diagnosis, then the smallest treatment that works.

## Method

```text
1 pick a slow interaction   2 record it   3 find the expensive commit
4 ask why those rendered    5 fix         6 record again
```

## Move state down

```jsx
import { useState } from 'react';
function SlowList() { return <ul><li>many rows</li></ul>; }
// Before: typing re-renders SlowList because the state lives in App.
// After: the state lives in Search, so SlowList is left alone.
function Search() { const [q, setQ] = useState(''); return <input value={q} onChange={(e) => setQ(e.target.value)} />; }
export default function App() { return (<><Search /><SlowList /></>); }
```

## The Profiler component

`<Profiler id onRender>` reports `actualDuration` and `baseDuration` for a subtree.

```js
const saved = (base, actual) => Math.round((1 - actual / base) * 100);
console.log(saved(20, 5));   // -> 75
```

## Beyond React

Network waterfalls, large bundles, layout thrash and heavy synchronous work often matter more.

## Common mistakes

- - Optimising by guesswork.
- - Counting renders instead of time.
- - Ignoring the slowest user devices.
- - Adding memo everywhere.
- - No regression check afterwards.

## Interview questions

**1. How do you debug a slow interaction?**
Reproduce it, profile it, find expensive commits and long tasks, explain why they happen, fix and verify.

**2. What causes a component to re-render?**
Its own state, a consumed context value, or its parent rendering.

**3. What is state colocation?**
Placing state as low as possible so fewer components are affected.

**4. What do actual and base duration mean?**
Time spent this commit versus the estimated time to render the whole subtree without memoisation.

**5. Which user metric reflects interaction slowness?**
Interaction to Next Paint.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useState, useEffect } from 'react';

function Slow() { console.log('Slow'); return null; }

function Toggler({ children }) {
  const [n, setN] = useState(0);
  console.log('Toggler', n);
  useEffect(() => { if (n === 0) setN(1); }, [n]);
  return children;
}

export default function App() {
  return <Toggler><Slow /></Toggler>;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
Toggler 0
Slow
Toggler 1
```

`<Slow />` was created by App, which did not re-render, so React sees the identical element and skips it.
