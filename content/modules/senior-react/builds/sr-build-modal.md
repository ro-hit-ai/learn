# Build: accessible modal

## 5-minute revision card

**Key rules**

- Move focus in on open.
- Keep Tab inside.
- Escape closes.
- Return focus to the opener.
- Give the dialog a name.

**3 gotchas**

- Portal events still bubble through the React tree.
- Background content stays reachable without inert or a trap.
- A drag that ends on the backdrop can close by accident.

**3 interview one-liners**

- *Native option?* dialog with showModal.
- *Name a dialog?* aria-labelledby pointing to its title.
- *Focus after close?* Back to what opened it.

---

**Track:** Senior · **Level:** BUILD. In production, consider the native `dialog` element first. Building it by hand teaches what that element does.

## Mental model

A **meeting room with the door closed**: you cannot wander out by accident, and when you leave you return to your own desk.

## Lifecycle

```text
open: remember activeElement -> render portal -> focus first control
Tab:  last -> first      Shift+Tab: first -> last
close: remove -> focus remembered element
```

## Cycle index

```js
const next = (i, n, back) => (i + (back ? -1 : 1) + n) % n;
console.log(next(2, 3, false), next(0, 3, true));   // -> 0 2
```

## Common mistakes

- - Focus left on the page behind.
- - No visible close control.
- - Closing on inner clicks.
- - Body still scrolls.
- - Listeners not removed.

## Interview questions

**1. What makes a modal accessible?**
Dialog role and name, focus moved in, contained and restored, Escape and an inert background.

**2. Why a portal?**
To avoid clipping and stacking context problems.

**3. Native dialog benefits?**
Built-in modality, top layer and Escape handling.

**4. How handle nested modals?**
Keep a stack and let only the top respond.

**5. How test it?**
Keyboard interactions and focus assertions by role.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { createPortal } from 'react-dom';

export default function App() {
  return (
    <div onClickCapture={() => console.log('parent')}>
      {createPortal(<button ref={(b) => { if (b && !b.dataset.done) { b.dataset.done = '1'; queueMicrotask(() => b.click()); } }} onClick={() => console.log('child')}>x</button>, document.body)}
    </div>
  );
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
parent
child
```

React events follow the component tree, not the DOM position, and the capture phase runs on the ancestor first.
