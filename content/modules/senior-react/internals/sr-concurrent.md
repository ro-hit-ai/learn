# Concurrent rendering

## 5-minute revision card

**Key rules**

- Concurrent rendering is cooperative, not parallel.
- Urgent updates can interrupt transitions.
- A render that is never committed must leave no trace.
- Subscribe to external stores with useSyncExternalStore.
- createRoot enables the modern behaviour.

**3 gotchas**

- Mutating a variable outside the component during render.
- Reading a mutable global in render, which can show two values on one screen.
- getSnapshot returning a new object every time.

**3 interview one-liners**

- *Concurrent means?* React can pause, resume or abandon rendering.
- *Tearing?* Different parts of one screen showing different versions of data.
- *External store hook?* useSyncExternalStore.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A chef preparing a large banquet dish who can **put it aside to serve a glass of water** immediately, then continue, or start again if the order changed.

## Urgent versus transition

```text
without priorities:  [====== render big list ======][ keypress waits ]
with a transition:   [== list ==][key][== list again with new text ==]
```

## Purity

```js
let rendered = 0;
const impure = () => `item ${++rendered}`;
console.log(impure(), impure());   // -> item 1 item 2
```

The same input gave different output. If React renders twice, the screen depends on how many attempts happened.

## External stores

```jsx
import { useSyncExternalStore } from 'react';
let count = 0;
const listeners = new Set();
export const store = {
  increment() { count += 1; listeners.forEach((l) => l()); },
  subscribe(l) { listeners.add(l); return () => listeners.delete(l); },
  getSnapshot: () => count,
};
export function useCount() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
```

The hook guarantees every component in one commit sees the same snapshot.

## Common mistakes

- - Believing React renders on several threads.
- - Subscribing to a store with a plain effect and missing early changes.
- - Returning fresh objects from getSnapshot, causing endless renders.
- - Depending on render counts.
- - Ignoring Strict Mode warnings.

## Interview questions

**1. What is concurrent rendering?**
React's ability to prepare updates interruptibly so urgent ones are handled first and unfinished work can be discarded.

**2. What is tearing?**
Inconsistent values from a mutable external source being read during a render that was paused in between.

**3. How does useSyncExternalStore help?**
It reads a snapshot and re-renders consistently, forcing synchronous updates if the store changes mid-render.

**4. Does concurrency make renders faster?**
Not by itself; it keeps the interface responsive by ordering work.

**5. What must your components do to be safe?**
Be pure, put effects in effects or handlers, and clean up.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let total = 0;
const render = (items) => { for (const i of items) total += i; return total; };
console.log(render([1, 2]));
console.log(render([1, 2]));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
6
```

The "render" mutates an outer variable, so a repeat gives a different result: exactly what Strict Mode's double invocation exposes.
