# Portals

## 5-minute revision card

**Key rules**

- A portal changes where the DOM goes, not where the component sits in React.
- Context and events follow the React tree.
- Use portals to escape overflow and stacking contexts.
- Manage focus yourself.
- Prefer native dialog or popover when they fit.

**3 gotchas**

- A click inside a portal still reaches the React parent's onClick.
- document is not available during server rendering.
- CSS selectors based on DOM ancestry no longer apply.

**3 interview one-liners**

- *createPortal arguments?* Children and a DOM container.
- *Does context cross a portal?* Yes.
- *Why portal a tooltip?* To avoid being clipped by ancestors.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **speaker wired to another room**: the sound comes out elsewhere, but the volume knob and wiring still belong to the original system.

## Two trees

```text
React tree                DOM tree
App                       <body>
 └ Card (overflow hidden)  ├ <div id="root"> ... Card
     └ Tooltip (portal)    └ <div class="tooltip">   <- here
```

## Code

```jsx
import { createPortal } from 'react-dom';
export function Toast({ children }) {
  return createPortal(<div role="status">{children}</div>, document.body);
}
```

## Events

Events bubble according to the React tree. A `onClick` on `Card` fires for clicks inside the tooltip. Stop propagation or restructure if that is wrong.

## Server rendering

Render the portal only after mount, when `document` exists.

```js
const canPortal = typeof document !== 'undefined';
console.log(canPortal);   // -> false
```

## Common mistakes

- - Using a portal when plain CSS would do.
- - Forgetting focus and Escape for dialogs.
- - Creating a new container node on every render.
- - Assuming DOM `contains` reflects React ancestry.
- - Leaving containers behind after unmount.

## Interview questions

**1. What is a portal?**
A way to render a subtree into a different DOM node while keeping it in the same React tree.

**2. Why use one for modals?**
To avoid clipping and z-index traps from ancestors.

**3. Do events bubble through portals?**
Yes, through React ancestors, even though the DOM position differs.

**4. What else does a modal need?**
Focus movement and containment, Escape, a label, and inert background.

**5. How handle server rendering?**
Create the portal after mounting on the client.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useEffect, useRef } from 'react';

function Inside() {
  const ref = useRef(null);
  useEffect(() => { ref.current.click(); }, []);
  return createPortal(<button ref={ref} onClick={() => console.log('button')}>x</button>, document.body);
}

export default function App() {
  return (
    <div id="card" onClick={(e) => console.log('card', e.currentTarget.contains(e.target))}>
      <Inside />
    </div>
  );
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
button
card false
```

The click bubbles to the React parent although, in the real DOM, the button is not inside that div.
