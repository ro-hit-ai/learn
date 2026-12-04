# List virtualization

## 5-minute revision card

**Key rules**

- Render only visible rows plus overscan.
- A spacer keeps the full scroll height.
- Offset the rendered slice to its true position.
- Key rows by data id.
- Try pagination or content-visibility first.

**3 gotchas**

- Find in page cannot find unmounted rows.
- Row state is lost when rows unmount.
- Unknown heights cause jumping.

**3 interview one-liners**

- *Overscan?* Extra rows rendered beyond the view to avoid blank gaps.
- *Windowing?* Another name for virtualisation.
- *Where keep row state?* Outside the row component.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **train window**: the track is long, but only the scenery in the window needs to be painted, as long as the journey still takes the right distance.

## Geometry

```text
scroll container (fixed height)
 └ spacer (rows x rowHeight)
     └ slice (translated down by start x rowHeight)
          visible rows + overscan
```

## Maths

```js
function slice(scrollTop, height, row, total, over = 1) {
  const start = Math.max(0, Math.floor(scrollTop / row) - over);
  const end = Math.min(total, Math.ceil((scrollTop + height) / row) + over);
  return [start, end];
}
console.log(slice(0, 100, 20, 1000).join());     // -> 0,6
console.log(slice(400, 100, 20, 1000).join());   // -> 19,26
```

Here `end` is exclusive.

## Variable heights

Estimate, measure rendered rows, cache the sizes and keep an anchor stable. Libraries such as TanStack Virtual do this.

## Accessibility

Tell assistive technology the full size (`aria-setsize`, `aria-posinset`) and keep keyboard focus from disappearing.

## Common mistakes

- - Virtualising twenty rows.
- - Index keys.
- - No spacer, so the scrollbar lies.
- - Expensive work in every scroll event.
- - Ignoring focus when its row unmounts.

## Interview questions

**1. How does virtualisation work?**
It mounts only the items in view, using a spacer and offsets so scrolling behaves as if all were present.

**2. When is it worth it?**
For thousands of rows or expensive rows where DOM size hurts.

**3. What breaks?**
Browser find, anchor links, print, some accessibility and uncontrolled row state.

**4. How handle dynamic heights?**
Measure with ResizeObserver and cache sizes with estimates.

**5. What alternatives exist?**
Pagination, infinite loading with limits, or CSS content-visibility.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const total = 10000, row = 30, view = 300;
console.log(total * row);
console.log(Math.ceil(view / row) + 2);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
300000
12
```

The scroll area must be 300,000 px tall while only about a dozen rows are mounted.
