# Render and commit phases

## 5-minute revision card

**Key rules**

- Render calculates; it must be pure.
- Commit changes the DOM and attaches refs.
- Layout effects run before the browser paints.
- Effects usually run after paint.
- Updates in the same event are batched.

**3 gotchas**

- Reading the DOM during render.
- Setting state unconditionally in render.
- Expecting state to change on the next line after setting it.

**3 interview one-liners**

- *Two phases?* Render (compute) and commit (apply).
- *useLayoutEffect when?* To measure and adjust before the user sees a frame.
- *Batching?* Several updates produce one render.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Writing a **new draft of a page** (render) versus **printing it** (commit). You may write several drafts and throw them away; only the printed one reaches the reader.

## Timeline

```text
trigger (mount or state change)
  -> render: call components, compare
  -> commit: mutate DOM, set refs
       -> layout effects (synchronous)
  -> browser paints
       -> effects
```

## Order between parent and child

```text
render:  Parent, then Child
effects: Child first, then Parent
cleanup: runs before the next run of the same effect
```

## Snapshots and queues

```js
let state = 0;
const queue = [(s) => s + 1, (s) => s + 1, () => 10, (s) => s + 1];
for (const update of queue) state = update(state);
console.log(state);   // -> 11
```

Each updater receives the result of the previous one; a plain value replaces it.

## Where side effects go

Event handlers for things the user did; effects for synchronising with something outside React.

## Common mistakes

- - Fetching in render.
- - Using an effect to compute derived data.
- - Forgetting cleanup.
- - Measuring layout in a normal effect and causing a flicker.
- - Assuming effects run once in development.

## Interview questions

**1. What happens when state changes?**
React schedules a render, calls the affected components, compares the result, commits changes to the DOM and then runs effects.

**2. useEffect versus useLayoutEffect?**
Layout effects run synchronously after DOM mutation and before paint; effects are deferred and do not block painting.

**3. Why must render be pure?**
React may call it more than once or discard the result.

**4. What is automatic batching?**
Multiple state updates, including in promises and timeouts, are combined into one render.

**5. Why does Strict Mode run effects twice in development?**
To reveal missing cleanup.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useEffect, useLayoutEffect } from 'react';

function Child() {
  console.log('render child');
  useEffect(() => { console.log('effect child'); }, []);
  useLayoutEffect(() => { console.log('layout child'); }, []);
  return null;
}

export default function App() {
  console.log('render app');
  useEffect(() => { console.log('effect app'); }, []);
  useLayoutEffect(() => { console.log('layout app'); }, []);
  return <Child />;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
render app
render child
layout child
layout app
effect child
effect app
```

Rendering goes parent to child. All layout effects run before ordinary effects, and in each group children run before parents.
