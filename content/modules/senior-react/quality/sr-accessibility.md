# Accessibility in React

## 5-minute revision card

**Key rules**

- A native element beats ARIA.
- Everything works with the keyboard.
- Every control has a name.
- Move focus on purpose when the view changes.
- Announce important changes that happen elsewhere.

**3 gotchas**

- A clickable div has no keyboard support.
- A live region added together with its text may not be announced.
- Removing the focus outline.

**3 interview one-liners**

- *First rule of ARIA?* Do not use it when HTML already does the job.
- *Polite or assertive?* Polite, unless urgent.
- *Accessible name from?* Content, label or aria-label.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Imagine using your app **with the screen off and no mouse**. A screen reader reads names, roles and states; the keyboard is your only hand.

## The four questions per control

```text
Can I reach it?   Can I operate it?   What is it called?   What state is it in?
```

## Native first

```jsx
export const Good = ({ onSave }) => <button type="button" onClick={onSave}>Save</button>;
```

A `div` would need a role, `tabIndex`, Enter and Space handling and a disabled state.

## Focus management

After deleting an item, closing a dialog or changing route, decide where focus goes.

## Live regions

```jsx
export const Status = ({ text }) => <p role="status">{text}</p>;
```

Keep the element mounted and change its text.

## Testing

Tab through the page, zoom to 200%, run an automated checker and try a screen reader. Automated tools find only part of the problems.

## Contrast arithmetic

```js
const lum = (c) => c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
console.log(ratio([0, 0, 0], [255, 255, 255]).toFixed(1));   // -> 21.0
```

Normal text needs at least 4.5 to 1 at level AA.

## Common mistakes

- - Icon buttons without names.
- - Headings chosen for size.
- - Modals that leak focus.
- - aria-label overriding visible text with something different.
- - Treating a clean automated report as accessible.

## Interview questions

**1. How do you make a custom control accessible?**
Prefer a native element; otherwise add role, name, state, focusability and the expected keys.

**2. What is focus management?**
Deliberately placing and restoring focus when content appears, disappears or navigates.

**3. How announce async results?**
A persistent live region such as role status or alert.

**4. What is an accessible name?**
The text assistive technology uses for a control.

**5. How do you test accessibility?**
Keyboard use, automated checks, screen reader spot checks and role-based tests.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { useId } from 'react';

function Field() { const id = useId(); console.log(typeof id, id.length > 0); return null; }
function Pair() { const a = useId(); const b = useId(); console.log(a === b); return null; }

export default function App() {
  return <><Field /><Pair /></>;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
string true
false
```

`useId` returns a string, and each call produces a different id.
