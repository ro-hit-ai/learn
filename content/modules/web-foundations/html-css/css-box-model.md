# The CSS box model

Every element on a page is a **rectangular box**. Understanding how its size is calculated
fixes most "why is this too wide?" problems.


## Mental model

Every element is a **picture in a frame on a wall**. The picture is the content, the mat around it is the
padding, the frame is the border, and the empty wall space around the frame is the margin.
`content-box` measures just the picture; `border-box` measures to the outer edge of the frame.

## The four layers

From the inside out:

```
+----------------------------- margin ------------------------------+
|  +-------------------------- border ---------------------------+  |
|  |  +----------------------- padding ----------------------+   |  |
|  |  |                       content                         |   |  |
|  |  +-------------------------------------------------------+   |  |
|  +--------------------------------------------------------------+  |
+--------------------------------------------------------------------+
```

- **content:** the text or image itself; sized by `width` and `height`.
- **padding:** space *inside* the border, around the content. It shows the background colour.
- **border:** the line around the padding.
- **margin:** space *outside* the border, pushing other elements away. Always transparent.

## How wide is it? (content-box)

By default, `width` sets only the **content**. Padding and border are added on top:

```css
.card {
  width: 300px;
  padding: 20px;          /* +20 left, +20 right */
  border: 2px solid #ccc; /* +2 left, +2 right */
  margin: 16px;           /* outside the box */
}
/* visible box = 300 + 40 + 4 = 344px wide
   space it takes in the layout = 344 + 32 (margins) = 376px */
```

## border-box: the sane default

With `box-sizing: border-box`, `width` means the **whole visible box**, including padding and border.
The content area shrinks to make room:

```css
.card { box-sizing: border-box; width: 300px; padding: 20px; border: 2px solid #ccc; }
/* visible box = 300px; content = 300 - 40 - 4 = 256px */
```

Almost every project adds this reset at the top of its CSS:

```css
*, *::before, *::after {
  box-sizing: border-box;
}
```

(Tailwind CSS does this for you.)

## Shorthands

`padding` and `margin` take 1 to 4 values, going **clockwise from the top**:

```css
padding: 10px;                 /* all four sides */
padding: 10px 20px;            /* top/bottom 10, left/right 20 */
padding: 5px 10px 15px 20px;   /* top, right, bottom, left */
margin: 0 auto;                /* centers a block that has a width */
```

## Two surprises

**Margin collapse.** When two block elements are stacked, their vertical margins don't add up;
the larger one wins. A `margin-bottom: 20px` above a `margin-top: 30px` gives a 30px gap, not 50px.

**Inline elements.** `<a>`, `<span>` and `<strong>` are *inline*: `width` and `height` are ignored,
and vertical margins don't push other lines away. Use `display: inline-block` (or `block`)
when you need an inline element to respect its size, for example a button-like link.

## See it in DevTools

Right-click an element, choose **Inspect**, then open the **Computed** tab. The box diagram
shows the exact content, padding, border and margin sizes. Hovering an element highlights each layer.

## Common mistakes

- **Forgetting that padding and border add width** (with `content-box`), causing overflow and a horizontal scrollbar.
- **Using margin for inner spacing.** The background doesn't extend into margin; use padding inside, margin outside.
- **Being surprised by margin collapse** between stacked blocks.
- **Setting width or height on an inline element** (like `<a>`) and nothing happens. Use `inline-block` or `block`.
- **Fixed `height` on text boxes.** Longer text overflows. Prefer `min-height` or let content decide.

## Interview questions

**1. Explain the CSS box model.**
Every element is a box of content, padding, border and margin, from the inside out.

**2. What is the difference between `content-box` and `border-box`?**
With `content-box`, `width` is the content only, so padding and border are added. With `border-box`, `width` includes padding and border.

**3. What is margin collapsing?**
Vertical margins of stacked block elements combine into the larger one. It doesn't happen in flex or grid containers or for horizontal margins.

**4. What is the difference between block, inline and inline-block?**
Block takes the full width and starts a new line. Inline flows in text and ignores width and height. Inline-block flows in text but respects width, height and vertical spacing.

**5. When do you use padding and when margin?**
Padding is space inside the element (part of its background); margin is space outside that pushes other elements away.

## Key points

- Box = content + padding + border, with margin outside.
- Default `content-box`: `width` is the content only; padding and border are added.
- Use `box-sizing: border-box` everywhere so `width` means what you expect.
- Shorthands go top, right, bottom, left.
- Vertical margins collapse; inline elements ignore width and height.
