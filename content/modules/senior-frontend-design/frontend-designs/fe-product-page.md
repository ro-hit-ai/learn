# Frontend design: e-commerce product page

## 5-minute revision card

**Key rules**

- Product content should arrive in the HTML.
- Prioritise the main image.
- Selected variant lives in the URL.
- Check stock and price on the server.
- Load reviews and recommendations later.

**3 gotchas**

- A blank page until JavaScript loads.
- Buttons that look ready before hydration.
- Cached price shown as final.

**3 interview one-liners**

- *SSG vs SSR?* Built ahead versus rendered per request.
- *Why URL variants?* Sharing, back button and search engines.
- *Layout shift fix?* Reserve space for late content.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **shop display**: the product and its price tag must be visible the instant you look; reviews and "you may also like" can be arranged while you browse.

## Architecture

```text
server render: title, images, price, options  (cached at the edge)
client:        variant picker, add to cart, stock check
deferred:      reviews, recommendations
```

## Rendering choice

| Strategy | Fits |
|---|---|
| static with revalidation | large stable catalogue |
| server per request | personalised or fast-changing |
| client only | private tools, rarely product pages |

## Variants

```js
const variants = [{ size: 'S', colour: 'red', stock: 0 }, { size: 'M', colour: 'red', stock: 3 }, { size: 'S', colour: 'blue', stock: 2 }];
const sizesFor = (colour) => variants.filter((v) => v.colour === colour && v.stock > 0).map((v) => v.size);
console.log(sizesFor('red').join(), sizesFor('blue').join());   // -> M S
```

Show unavailable combinations as disabled with a reason, not missing.

## Add to cart

Optimistic count, server confirms price and stock, clear message when it changed.

## Money

```js
console.log(new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(1999 / 100));   // -> $19.99
```

## Common mistakes

- - Huge scripts before anything shows.
- - Lazy loading the hero image.
- - Price computed only in the browser.
- - No out-of-stock state.
- - Reviews injected as raw HTML.

## Interview questions

**1. Which rendering strategy and why?**
Pre-render or server render for fast first content and indexing, revalidating as data changes, with live stock checked client side or at action time.

**2. How improve LCP here?**
Discover the main image early with the right size and priority, cache HTML and reduce blocking resources.

**3. What is hydration?**
Attaching client behaviour to server-rendered markup; until then interactions may not work.

**4. How handle a price change while viewing?**
Revalidate on add to cart and show the new price for confirmation.

**5. How support search engines?**
Meaningful server HTML, structured data, canonical URLs and descriptive titles.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const url = new URL('https://shop.test/p/1?colour=red');
url.searchParams.set('size', 'M');
console.log(url.search);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
?colour=red&size=M
```

Setting a new parameter appends it while keeping the existing selection.
