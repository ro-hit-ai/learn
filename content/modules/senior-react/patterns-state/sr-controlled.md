# Controlled and uncontrolled component APIs

## 5-minute revision card

**Key rules**

- Controlled: value comes from props.
- Uncontrolled: the component owns it, seeded by defaultValue.
- Call onChange in both modes.
- Do not switch modes during a lifetime.
- Never copy a controlled prop into state.

**3 gotchas**

- `value={undefined}` quietly means uncontrolled.
- Mirroring props into state with an effect.
- Calling onChange when the prop changes rather than when the user acts.

**3 interview one-liners**

- *defaultValue?* Initial value for uncontrolled use.
- *Source of truth in controlled mode?* The parent.
- *How detect mode?* Whether value is undefined.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **thermostat**: either you set it yourself and it remembers (uncontrolled), or a building system dictates the setting and your turn of the dial is only a request (controlled).

## The hook

```jsx
import { useState } from 'react';
export function useControllable(value, defaultValue, onChange) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = (next) => { if (!controlled) setInner(next); onChange?.(next); };
  return [current, set];
}
```

## Behaviour

```text
controlled:   user acts -> onChange(next) -> parent decides -> new value prop
uncontrolled: user acts -> internal state -> onChange(next)
```

## Why undefined matters

```js
const mode = (value) => (value === undefined ? 'uncontrolled' : 'controlled');
console.log(mode(undefined), mode(null), mode(''), mode(0));   // -> uncontrolled controlled controlled controlled
```

## Common mistakes

- - Providing value without onChange.
- - Internal state that drifts from the prop.
- - Different event shapes in each mode.
- - Using null and undefined interchangeably.
- - No way to reset an uncontrolled component.

## Interview questions

**1. Controlled versus uncontrolled?**
Whether the current value is owned by the parent through props or by the component itself.

**2. How support both?**
Treat a defined value prop as controlled, otherwise keep internal state from defaultValue, and always report changes.

**3. Why not sync props into state?**
It creates two sources of truth and an extra render with stale values.

**4. How reset an uncontrolled component?**
Change its key.

**5. When prefer uncontrolled?**
When nobody else needs the value until submit.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useState, useEffect } from 'react';

function Field({ initial }) {
  const [value] = useState(initial);
  console.log('prop', initial, 'state', value);
  return null;
}

export default function App() {
  const [initial, setInitial] = useState('a');
  useEffect(() => { if (initial === 'a') setInitial('b'); }, [initial]);
  return <Field initial={initial} />;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
prop a state a
prop b state a
```

State initialises once. Later prop changes do not update it, which is the meaning of a `default` value.
