# React 19 features

## 5-minute revision card

**Key rules**

- An action is an async function run in a transition.
- useActionState gives result, action and pending.
- useOptimistic shows a guess while the action runs.
- use reads a promise or context, even conditionally.
- In React 19, ref is a normal prop for function components.

**3 gotchas**

- Optimistic state disappears when the action ends: commit the real state.
- A promise created during render is new every time.
- useFormStatus only reads a parent form.

**3 interview one-liners**

- *Pending state from?* useActionState or useTransition.
- *form action prop accepts?* A function receiving FormData.
- *use vs hooks?* use may be called inside conditions and loops.

---

**Track:** Senior · **Level:** CORE. This lesson needs React 19. MERN Sprint's own client uses React 18, so do the practice in the local lab.

## Mental model

An action is **posting a parcel with tracking**: you see "in transit", you may pencil in its arrival, and the official record replaces your pencil note.

## useActionState

```jsx
import { useActionState } from 'react';
export function Rename({ save }) {
  const [error, submit, pending] = useActionState(async (_previous, data) => {
    return await save(data.get('name'));
  }, null);
  return <form action={submit}><input name="name" aria-label="Name" /><button disabled={pending}>Save</button>{error && <p role="alert">{error}</p>}</form>;
}
```

## Optimistic flow

```text
action starts -> addOptimistic(guess) -> UI shows guess
action ends   -> optimistic layer dropped -> real state shown
```

## Other changes

`<Context value={x}>` works as a provider, refs can be passed as props and ref callbacks may return a cleanup. Document metadata tags can be rendered inside components.

## Reducer shape

```js
const action = async (previous, name) => (name ? { ok: previous.ok + 1 } : previous);
action({ ok: 0 }, 'x').then((s) => console.log(s.ok));   // -> 1
```

## Common mistakes

- - Expecting optimistic values to persist.
- - Creating promises for use during render.
- - Throwing for expected validation errors.
- - Calling the optimistic setter outside an action.
- - Assuming these exist in React 18.

## Interview questions

**1. What is an action in React 19?**
A function, often async, run within a transition so React tracks pending state, errors and optimistic updates.

**2. What does useActionState return?**
The current result, a function to dispatch the action and a pending flag.

**3. How does useOptimistic behave on failure?**
When the action finishes the real state shows, so an unchanged state reverts the guess.

**4. What is special about use?**
It can read promises with Suspense and context, and may be called conditionally.

**5. What changed about refs?**
Function components can accept ref as a prop without forwardRef.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
function Input({ ref, label }) {
  return <input ref={ref} aria-label={label} />;
}

export default function App() {
  return <Input label="x" ref={(node) => { if (node) console.log('got', node.tagName); return () => console.log('cleanup'); }} />;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
got INPUT
```

In React 19 `ref` arrives as a prop. The cleanup would run only when the node is detached.
