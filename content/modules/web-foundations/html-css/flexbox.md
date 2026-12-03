# Flexbox

**Flexbox** lays out items in a **row or a column** and controls how they are spaced and aligned.
It's the tool for navbars, centering things, rows of cards, and most small layouts.


## Mental model

A flex container is a **shelf**. The items line up along the shelf (the **main axis**).
`justify-content` decides how they spread out *along* the shelf; `align-items` decides how they sit *across*
its depth (the **cross axis**). Stand the shelf upright with `flex-direction: column` and the two controls swap direction.

## Turn it on

Flexbox is set on the **parent** (the flex container). Its direct children become flex items:

```css
.row {
  display: flex;
}
```

```html
<div class="row">
  <div>One</div>
  <div>Two</div>
  <div>Three</div>
</div>
```

The three children now sit side by side.

## Two axes

- The **main axis** runs in the `flex-direction`: left to right for `row` (the default), top to bottom for `column`.
- The **cross axis** is perpendicular to it.

Almost everything in flexbox is "align along the main axis" or "align along the cross axis".

## Container properties

| Property | Controls | Common values |
|---|---|---|
| `flex-direction` | which way the main axis goes | `row` (default), `column` |
| `justify-content` | spacing along the **main** axis | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly` |
| `align-items` | alignment on the **cross** axis | `stretch` (default), `center`, `flex-start`, `flex-end` |
| `gap` | space between items | `1rem`, `16px` |
| `flex-wrap` | allow items onto new lines | `nowrap` (default), `wrap` |

Watch out: when you switch to `flex-direction: column`, the axes swap. `justify-content` then works
**vertically** and `align-items` **horizontally**.

## Item properties

Set on the children:

```css
.item { flex: 1; }        /* grow to share the free space equally */
.sidebar { flex: 0 0 250px; } /* don't grow, don't shrink, start at 250px */
.card { flex: 1 1 250px; }    /* start at 250px, grow and shrink as needed */
```

`flex` is shorthand for `flex-grow flex-shrink flex-basis`.

## Patterns you'll use constantly

**Navbar: logo left, links right, vertically centered**

```css
header { display: flex; justify-content: space-between; align-items: center; }
nav ul { display: flex; gap: 1rem; list-style: none; }
```

**Center anything**

```css
.center { display: flex; justify-content: center; align-items: center; min-height: 100vh; }
```

**Cards that wrap on small screens**

```css
.cards { display: flex; flex-wrap: wrap; gap: 1rem; }
.card { flex: 1 1 250px; }
```

## Common mistakes

- **Putting `display: flex` on the children** instead of the parent.
- **Mixing up `justify-content` and `align-items`**, especially after switching to `column`.
- **`align-items: center` on a container with no height.** It *is* centered, in a box exactly as tall as its content. Give the container a height (`min-height`).
- **Using margins between items** instead of `gap`.
- **Long words or fixed widths overflowing** a flex item. Add `flex-wrap: wrap`, or `min-width: 0` on the item.

## Interview questions

**1. What is the difference between `justify-content` and `align-items`?**
`justify-content` aligns items along the main axis; `align-items` aligns them along the cross axis.

**2. What does `flex: 1` mean?**
Shorthand for `flex-grow: 1; flex-shrink: 1; flex-basis: 0%`. Items share the free space equally.

**3. When do you use Flexbox and when Grid?**
Flexbox for one dimension (a row *or* a column); Grid for two dimensions (rows *and* columns).

**4. How do you center an element horizontally and vertically?**
On the parent: `display: flex; justify-content: center; align-items: center;` (and give the parent a height).

**5. What does `flex-wrap` do?**
Lets items move onto new lines when they don't fit, instead of shrinking or overflowing.

## Key points

- `display: flex` goes on the parent; it affects only direct children.
- `justify-content` = main axis, `align-items` = cross axis. They swap meaning with `column`.
- Use `gap` for spacing between items instead of margins.
- `flex: 1` makes items share space; `flex-wrap: wrap` lets them flow onto new lines.
- For two-dimensional grids (rows *and* columns), use CSS Grid (Day 3).
