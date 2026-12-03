# useState

React components are functions. Normal variables inside them are thrown away after every render,
so React gives you **state**: values it remembers between renders.

```jsx
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>;
}
```

- `useState(0)` gives you a pair: the current value and a **setter**.
- `0` is the initial value. It is only used on the first render.
- Calling `setCount` **schedules a re-render** with the new value.

## State is a snapshot

Inside one render, `count` never changes. The setter does not change the variable; it asks React to
render again with a new value.

```jsx
function handleClick() {
  setCount(count + 1);
  console.log(count); // still the old value!
}
```

Calling `setCount(count + 1)` three times in one click only adds **1**, because all three read the same `count`.

## Updater functions

When the next state depends on the previous one, pass a function:

```jsx
setCount((c) => c + 1);
setCount((c) => c + 1);
setCount((c) => c + 1); // +3
```

React queues the functions and runs them in order, each getting the latest value.

## Objects and arrays: replace, don't mutate

React compares the old and new value with `Object.is`. If you mutate the same object, React sees
"no change" and may skip the re-render.

```jsx
// Wrong
items.push(newItem);
setItems(items);

// Right: create a new array / object
setItems([...items, newItem]);
setUser({ ...user, age: 21 }); // keep the other fields!
```

`setUser({ age: 21 })` would **replace** the whole object and lose `name`. The setter does not merge.

## Rules of hooks

- Only call hooks at the **top level** of a component or custom hook.
- Never inside loops, conditions or nested functions.

React tracks hooks by call order, so the order must be the same on every render.

## Key points

- `const [value, setValue] = useState(initial)`.
- Setting state triggers a re-render; the current render's value does not change.
- Use `setX(prev => ...)` when the new value depends on the old.
- Never mutate state. Copy with spread.
