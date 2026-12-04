# useTransition and useDeferredValue

## 5-minute revision card

**Key rules**

- Keep the input's own state urgent.
- Wrap the expensive update in startTransition.
- Use useDeferredValue when you only receive the value.
- Memoise the slow child so it can skip urgent renders.
- Neither replaces doing less work.

**3 gotchas**

- Putting a controlled input's value inside a transition.
- Deferring without memo, so nothing is saved.
- Expecting it to behave like debounce.

**3 interview one-liners**

- *useTransition gives?* A pending flag and a start function.
- *useDeferredValue gives?* A version of a value that may lag behind.
- *Versus debounce?* No fixed delay; React yields to urgent work and finishes as soon as it can.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **fast lane and a slow lane**. Typing goes in the fast lane. Redrawing ten thousand results goes in the slow lane and gives way.

## Two tools

```text
you own the setter          -> startTransition(() => setFilter(x))
you only receive the value  -> const deferred = useDeferredValue(value)
```

## Pattern

```jsx
import { useState, useTransition } from 'react';
export function Search({ onResults }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <input value={text} onChange={(e) => { setText(e.target.value); startTransition(() => setQuery(e.target.value)); }} />
      {isPending ? 'updating…' : query}
    </>
  );
}
```

## Why memo matters

```text
urgent render:  input updates, <List q={oldDeferred}> unchanged -> skipped by memo
deferred render: <List q={new}> renders, can be interrupted
```

## Async actions

In React 19 `startTransition` can take an async function, and the pending flag covers it.

## Common mistakes

- - Wrapping every update.
- - No visual hint that content is stale.
- - Using transitions to hide a slow algorithm.
- - Forgetting that state updates after an await need their own transition in React 19.
- - Measuring only in development builds.

## Interview questions

**1. What problem do transitions solve?**
They keep urgent interactions responsive while a heavy update renders in the background.

**2. useTransition or useDeferredValue?**
Transition when you control the update; deferred value when the value comes from props or elsewhere.

**3. How is this different from debouncing?**
Debouncing waits a fixed time; deferring starts immediately and is interruptible.

**4. How do you show stale content?**
Compare the value with the deferred value and dim the list.

**5. Does a transition reduce total work?**
No; it reorders it, and may repeat some.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useState, useDeferredValue, useEffect } from 'react';

export default function App() {
  const [n, setN] = useState(1);
  const deferred = useDeferredValue(n);
  console.log('n', n, 'deferred', deferred);
  useEffect(() => { if (n === 1) setN(2); }, [n]);
  return null;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
n 1 deferred 1
n 2 deferred 1
n 2 deferred 2
```

The urgent render shows the new `n` with the old deferred value; React then renders again in the background with both updated.
