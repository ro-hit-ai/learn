# Fiber and reconciliation

## 5-minute revision card

**Key rules**

- An element is a description; a fiber is React's working record for it.
- State belongs to a position in the tree plus type and key.
- A different type at the same position replaces the whole subtree.
- Keys identify siblings across renders.
- Rendering may be paused or repeated, so keep it pure.

**3 gotchas**

- Index keys move state to the wrong row after reordering.
- Defining a component inside another remounts it every render.
- A random key remounts on every render.

**3 interview one-liners**

- *What is reconciliation?* Comparing the new element tree with the current one to decide what changes.
- *Why fibers?* Units of work that can be paused, resumed and prioritised.
- *How reset state?* Change the key.

---

**Track:** Senior · **Level:** CORE.

## Mental model

React keeps a **seating chart**. Each seat is a position in the tree. Whoever sits in the same seat with the same name tag (type and key) is treated as the same person and keeps their belongings (state).

## Three layers

```text
element   {type, props, key}     new on every render, cheap description
fiber     state, effects, links  long-lived record per position
DOM node  what the browser shows
```

## The comparison rules

```text
same type, same key      -> keep fiber and state, update props
different type           -> destroy subtree, build a new one
list children            -> match by key, then by position
```

```jsx
// Same seat, same type: Counter keeps its state when `big` changes.
function Same({ big }) {
  return <div>{big ? <Counter size="xl" /> : <Counter size="sm" />}</div>;
}
// Different wrapper type: the Counter below is recreated when `big` changes.
function Different({ big }) {
  return big ? <section><Counter /></section> : <div><Counter /></div>;
}
function Counter() { return null; }
export { Same, Different };
```

## Keys

```js
const before = [{ id: 'a' }, { id: 'b' }];
const after = [{ id: 'new' }, ...before];
const keptById = after.filter((x) => before.some((y) => y.id === x.id)).length;
const sameByIndex = after.filter((x, i) => before[i]?.id === x.id).length;
console.log(keptById, sameByIndex);   // -> 2 0
```

With ids, two rows are recognised after an insert at the top. With index keys, every position now holds different data.

## Why fiber

Older React rendered a whole tree in one uninterruptible pass. Fibers form a linked structure (child, sibling, return), so React can do a little, yield to the browser, and continue, or throw the work away for something more urgent.

## Common mistakes

- - Treating the virtual DOM as the speed trick; the point is a predictable model with batched updates.
- - Using array index keys on editable lists.
- - Mutating state and expecting a re-render.
- - Nesting component definitions.
- - Relying on render running exactly once.

## Interview questions

**1. What is a fiber?**
An object holding a component's state, props, effects and tree links; it is React's unit of work.

**2. When does React preserve state?**
When the same component type appears at the same position with the same key between renders.

**3. Why are keys important?**
They let React match list items across renders so state and DOM follow the right data.

**4. Is the diff optimal?**
No; React uses linear-time heuristics based on type and key rather than a minimal tree edit.

**5. How do you deliberately reset a form when the user changes?**
Give the form a key based on the user id.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useState, useEffect } from 'react';

function Child({ label }) {
  const [born] = useState(label);
  console.log('render', label, 'born as', born);
  return null;
}

export default function App() {
  const [step, setStep] = useState(1);
  useEffect(() => { if (step === 1) setStep(2); }, [step]);
  return <Child key="same" label={step === 1 ? 'first' : 'second'} />;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
render first born as first
render second born as first
```

Type, position and key did not change, so the fiber and its state were kept. Only the props are new; `useState` ignores its initial value after mounting.
