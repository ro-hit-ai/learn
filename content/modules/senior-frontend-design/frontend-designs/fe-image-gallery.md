# Frontend design: image gallery

## 5-minute revision card

**Key rules**

- Serve a size that matches the layout.
- Set width and height or aspect ratio.
- Lazy load offscreen images, not the main one.
- Preload neighbours in the viewer.
- Every image needs suitable alternative text.

**3 gotchas**

- Downloading originals as thumbnails.
- Lazy loading the largest above-the-fold image.
- A lightbox that loses keyboard focus.

**3 interview one-liners**

- *srcset?* Candidates the browser chooses from.
- *Modern formats?* AVIF and WebP, with fallbacks.
- *Focus on close?* Return it to the thumbnail that opened the viewer.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **gallery with postcards on the wall and originals in storage**: show small prints, fetch a large one only when a visitor asks.

## Architecture

```text
Gallery -> Grid -> Thumb (lazy)  --open--> Lightbox (dialog)
                                             prev | current | next (preloaded)
CDN image service: /img/{id}?w=400&fmt=avif
```

## Choosing a width

```js
const pick = (widths, css, dpr) => widths.find((w) => w >= css * dpr) ?? widths.at(-1);
console.log(pick([320, 640, 1280], 300, 2), pick([320, 640], 900, 2));   // -> 640 640
```

## Markup idea

```text
<img src srcset="... 320w, ... 640w" sizes="(min-width: 800px) 25vw, 50vw"
     width height loading="lazy" alt="...">
```

## Layouts

Fixed grid is simplest; masonry needs known aspect ratios to place items without reflow.

## Lightbox

A modal dialog: focus moves in, stays in, Escape closes, arrows navigate, focus returns.

## Large collections

Paginate, virtualise rows, and use tiny placeholders while loading.

## Common mistakes

- - No dimensions.
- - One size for all screens.
- - Hundreds of simultaneous requests.
- - Decorative images with noisy alt text.
- - Swipe with no button alternative.

## Interview questions

**1. How optimise image loading?**
Right sizes with srcset, modern formats, CDN, lazy loading below the fold, priority for the main image and reserved space.

**2. How avoid layout shift?**
Provide intrinsic dimensions or aspect ratios.

**3. How build the viewer accessibly?**
Use dialog semantics, manage focus, support keys and label controls.

**4. What do you preload?**
The previous and next images, respecting data saver and slow networks.

**5. How handle a failed image?**
Show a placeholder with the description and allow retry.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const preload = (i, n) => [i - 1, i + 1].filter((k) => k >= 0 && k < n);
console.log(preload(0, 5).join());
console.log(preload(2, 5).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
1,3
```

The first image has no predecessor; a middle one has two neighbours.
