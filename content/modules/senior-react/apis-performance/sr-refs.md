# Refs and imperative handles

## 5-minute revision card

**Key rules**

- A ref changes without re-rendering.
- Do not read or write refs during render, except lazy initialisation.
- Expose actions, not the whole node.
- Prefer props to imperative calls.
- In React 19, ref is an ordinary prop for function components.

**3 gotchas**

- Showing ref.current in the UI and expecting updates.
- A ref read before the element is attached.
- Inline callback refs running again on each render.

**3 interview one-liners**

- *Ref vs state?* Mutable memory that does not render versus data that does.
- *useImperativeHandle?* Customises what the parent receives through a ref.
- *Callback ref?* A function called with the node when it attaches.

---

**Track:** Senior · **Level:** CORE.

## Mental model

State is a **public scoreboard**: change it and everyone looks again. A ref is a **note in your pocket**.

## When

```text
timer ids, previous values, DOM nodes, instances   -> ref
anything shown on screen                            -> state
```

## A narrow handle

```jsx
import { useImperativeHandle, useRef } from 'react';
export function Field({ ref, label }) {
  const input = useRef(null);
  useImperativeHandle(ref, () => ({ focus: () => input.current.focus(), clear: () => { input.current.value = ''; } }), []);
  return <input aria-label={label} ref={input} />;
}
```

This uses React 19 style `ref` as a prop. React 18 needs `forwardRef`.

## Mutation without render

```js
const box = { current: 0 };
const bump = () => { box.current += 1; };
bump(); bump();
console.log(box.current);   // -> 2
```

## Callback refs

Useful to measure a node when it appears, or to keep a map of many nodes. React 19 lets a callback ref return a cleanup function.

## Common mistakes

- - Using refs to avoid thinking about state.
- - Exposing methods that set internal data from outside.
- - Creating a ref per list item with hooks in a loop.
- - Focusing during render.
- - Forgetting cleanup for third-party widgets.

## Interview questions

**1. When use a ref?**
For values that persist between renders without affecting output, and for direct DOM access.

**2. What is forwardRef for?**
Letting a parent's ref reach inside a component in React 18; React 19 passes ref as a prop.

**3. Why useImperativeHandle?**
To publish a small, stable API instead of the raw node.

**4. Is imperative code bad?**
It is appropriate for focus, scrolling, media and integration, not for data flow.

**5. How store refs for a dynamic list?**
A ref holding a Map, filled by callback refs.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useRef, useState, useEffect } from 'react';

export default function App() {
  const count = useRef(0);
  const [n, setN] = useState(0);
  console.log('render', n, count.current);
  useEffect(() => {
    if (n === 0) { count.current = 5; setN(1); }
  }, [n]);
  return null;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
render 0 0
render 1 5
```

Writing the ref did not render by itself; the state update did, and that render saw the ref's new value. (Reading a ref during render is done here only to demonstrate.)
