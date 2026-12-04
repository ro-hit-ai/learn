# Build: star rating

## 5-minute revision card

**Key rules**

- A rating is a single choice: radios fit.
- Hover is a preview, not the value.
- Show hover value if present, else the value.
- Name each option.
- Read-only is not the same as disabled input.

**3 gotchas**

- A value of 0 is valid and falsy.
- Clicking a checked radio fires no change.
- Shared name attributes merge two groups.

**3 interview one-liners**

- *Displayed value?* hover ?? value.
- *Why native radios?* Keyboard support for free.
- *Unique group name?* useId.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

**Pencilling in** while you hover, **inking** when you click.

## Display rule

```text
shown = hover ?? value        star i filled when i <= shown
```

## ?? matters

```js
const shown = (hover, value) => hover ?? value;
console.log(shown(null, 3), shown(0, 3), null || 3, 0 || 3);   // -> 3 0 3 3
```

## Common mistakes

- - Spans with click handlers only.
- - Storing hover as the value.
- - Using || where 0 matters.
- - No accessible names.
- - Two widgets sharing a group name.

## Interview questions

**1. How make it accessible?**
A fieldset of radios with a legend and a label per star.

**2. Controlled and uncontrolled?**
Accept value or defaultValue and report changes.

**3. How show half stars?**
For display, clip an overlay by percentage and give a text equivalent.

**4. Where keep hover?**
Local state, since no one else needs it.

**5. How test?**
Query radios by name and use keyboard and pointer events.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const fill = (v, max = 5) => '*'.repeat(v) + '.'.repeat(max - v);
console.log(fill(0), fill(3));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
..... ***..
```

Filled stars are those up to the value; the rest are empty.
