# Responsive design

More than half of web traffic is on phones. A **responsive** page adapts its layout to any screen width,
from a 360px phone to a 2560px monitor, using one set of HTML.

## Mental model

Think of your layout as **water, not ice**. By default it should flow to fill whatever container it's poured into
(fluid widths, wrapping, `fr`, `%`). Media queries are the few **breakpoints** where the shape of the container
changes so much that you rearrange the furniture (one column becomes three).

## Step 1: the viewport meta tag

Without this, phones pretend to be a 980px-wide desktop and shrink everything:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
```

It's in the HTML boilerplate. Never remove it.

## Step 2: be naturally responsive

Most responsiveness comes for free if you avoid fixed sizes:

```css
img { max-width: 100%; height: auto; }   /* images never overflow their box */
.container { width: min(1100px, 100% - 2rem); margin-inline: auto; }  /* max width + side padding */
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }
nav ul { display: flex; flex-wrap: wrap; gap: 1rem; }
h1 { font-size: clamp(1.75rem, 4vw, 3rem); }  /* grows with the screen, between a min and a max */
```

- Use `max-width` instead of `width` for big boxes.
- Use `rem`, `%`, `fr`, `vw` and `clamp()` rather than fixed `px` everywhere.

## Step 3: media queries for real layout changes

```css
/* Mobile first: these are the base styles (small screens) */
.layout { display: grid; gap: 1rem; }

/* From 768px wide and up (tablets and bigger) */
@media (min-width: 768px) {
  .layout { grid-template-columns: 240px 1fr; }
}

/* From 1024px and up */
@media (min-width: 1024px) {
  .layout { grid-template-columns: 240px 1fr 300px; }
}
```

**Mobile first** means: write the simple one-column phone styles first, then *add* complexity with `min-width` queries.
It produces less CSS than starting with desktop and undoing things for phones.

Common breakpoints: **640px, 768px, 1024px, 1280px** (Tailwind uses these). Choose breakpoints where *your* design breaks,
not for specific devices.

## Responsive images

```html
<img src="hero-800.jpg"
     srcset="hero-400.jpg 400w, hero-800.jpg 800w, hero-1600.jpg 1600w"
     sizes="(min-width: 768px) 50vw, 100vw"
     alt="People working at a desk" />
```

The browser picks the smallest file that looks sharp, which saves mobile data. Always write a useful `alt` text.

## Testing

In Chrome DevTools, press **Ctrl+Shift+M** (Device Toolbar) and drag the width from 320px upwards.
Watch for horizontal scrolling, text that's too small, buttons too small to tap (aim for about 44px), and overlapping elements.

## Common mistakes

- **Missing the viewport meta tag.** The page looks tiny on phones, and your media queries never fire as expected.
- **Fixed widths** like `width: 1200px` cause horizontal scrolling on phones. Use `max-width`.
- **Desktop-first CSS** full of overrides. Start mobile first with `min-width` queries.
- **Hiding important content on mobile** instead of rearranging it.
- **Testing only by shrinking the window a little.** Test at 320-375px, and on a real phone when you can.

## Interview questions

**1. What is responsive design?**
Building one page whose layout adapts to any screen size, using fluid units, flexible layouts and media queries.

**2. What does the viewport meta tag do?**
It tells mobile browsers to use the device's real width instead of a fake desktop width, so CSS sizes and media queries behave correctly.

**3. What does "mobile first" mean?**
Base styles target small screens, and `min-width` media queries add layout for larger screens.

**4. How do you make images responsive?**
`max-width: 100%; height: auto;` so they shrink with their container, and `srcset`/`sizes` so the browser downloads an appropriately sized file.

**5. What does `clamp()` do?**
`clamp(min, preferred, max)` picks the preferred value but never goes below the min or above the max. It's great for fluid font sizes.

## Key points

- Always include the viewport meta tag.
- Fluid first: `max-width`, `%`, `fr`, `rem`, `clamp()`, flex-wrap, auto-fit grids.
- Mobile first: base styles for phones, `min-width` queries for bigger screens.
- Responsive images: `max-width: 100%` and `srcset`.
- Test at 320px and up with the DevTools device toolbar.
