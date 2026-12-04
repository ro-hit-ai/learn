# Build: accordion

## 5-minute revision card

**Key rules**

- Headers are buttons inside headings.
- aria-expanded tells the state.
- aria-controls links to the panel.
- State belongs to the accordion.
- Store ids, not booleans per component.

**3 gotchas**

- Mutating a Set does not re-render.
- Index keys break when items reorder.
- Hidden panels must really be hidden from everyone.

**3 interview one-liners**

- *Simple native version?* details and summary.
- *Single mode state?* One id or null.
- *Multiple mode state?* A new Set on each change.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

A **chest of drawers**: sometimes a safety catch allows only one open at a time.

## Markup

```text
h3 > button[aria-expanded][aria-controls=p1]
div#p1[role=region][aria-labelledby=button]  (hidden when closed)
```

## Immutable toggle

```js
function toggle(open, id, multiple) {
  const next = new Set(multiple ? open : []);
  open.has(id) ? next.delete(id) : next.add(id);
  return next;
}
console.log([...toggle(new Set(['a']), 'b', false)].join(), [...toggle(new Set(['a']), 'b', true)].join());   // -> b a,b
```

## Common mistakes

- - Clickable divs as headers.
- - Mutating state.
- - Duplicate ids across instances.
- - Animating height by guesswork.
- - No way to open several when needed.

## Interview questions

**1. Which roles and attributes are needed?**
Buttons in headings with aria-expanded and aria-controls, panels labelled by their header.

**2. How support both modes?**
One toggle function with a multiple flag over a set of ids.

**3. Controlled version?**
Accept the open set and an onChange.

**4. Keyboard behaviour?**
Enter and Space natively, optionally arrows, Home and End between headers.

**5. Native alternative?**
details and summary.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = new Set(['x']);
const b = a.add('y');
console.log(a === b, a.size);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true 2
```

`add` mutates and returns the same set, so React would see no change.
