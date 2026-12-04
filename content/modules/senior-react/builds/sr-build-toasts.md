# Build: toast system

## 5-minute revision card

**Key rules**

- One provider owns the list.
- Each toast has a stable id and its own timer.
- Clear timers when a toast leaves.
- Keep the live region mounted.
- Important actions must not exist only in a toast.

**3 gotchas**

- A shared effect over the list restarts every timer on each change.
- Index keys move timers between toasts.
- Messages that vanish too quickly cannot be read.

**3 interview one-liners**

- *Where timer?* In each toast component's effect.
- *Role?* status for information, alert for urgent errors.
- *API shape?* useToast() returning a push function.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

A **noticeboard with self-removing notes**: each note carries its own egg timer.

## Shape

```text
ToastProvider (list, push, remove)
  app ... useToast().push('Saved')
  region[role=status]
    Toast (own timer) x n
```

## Cap the list

```js
const push = (list, item, max = 3) => [...list, item].slice(-max);
console.log(push([1, 2, 3], 4).join());   // -> 2,3,4
```

## Common mistakes

- - Timers never cleared.
- - Provider value recreated so all consumers re-render.
- - No manual dismiss.
- - Errors that auto-vanish.
- - Region mounted only with content.

## Interview questions

**1. How would you design a toast API?**
A provider holding the queue and a hook exposing push and dismiss.

**2. How manage timers correctly?**
Give each toast an effect that starts and clears its own timeout.

**3. How keep consumers from re-rendering?**
Put the stable push function in its own context.

**4. Accessibility?**
Persistent live region, enough reading time, pause on hover or focus and a dismiss button.

**5. Calling toasts outside React?**
Use a small external store the provider subscribes to.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { createContext, memo, useContext, useEffect, useState } from 'react';

const Push = createContext(null);
const Child = memo(function Child() { useContext(Push); console.log('child'); return null; });
const stable = () => {};

export default function App() {
  const [n, setN] = useState(0);
  useEffect(() => { if (n === 0) setN(1); }, [n]);
  console.log('parent', n);
  return <Push.Provider value={stable}><Child /></Push.Provider>;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
parent 0
child
parent 1
```

The context value never changes identity and the child is memoised, so only the parent renders again.
