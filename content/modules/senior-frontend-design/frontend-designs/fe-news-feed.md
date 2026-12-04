# Frontend design: news feed

## 5-minute revision card

**Key rules**

- Use cursor pagination.
- Deduplicate by id when merging.
- Render only what is near the viewport.
- Reserve space for media.
- Do not move content under the reader.

**3 gotchas**

- Inserting new posts above and making the page jump.
- Loading the same page twice from repeated observer events.
- Unbounded DOM growth.

**3 interview one-liners**

- *Why a sentinel?* An observed element near the end triggers the next page.
- *Virtualisation?* Mounting only visible items plus a buffer.
- *New posts?* Offer a "show new posts" button.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **window sliding down an endless scroll of paper**: only the part in the window needs to exist on screen, but the scroll bar must behave as if all of it does.

## Requirements

Read a feed, load more on scroll, like and comment, see new posts; works on phones.

## Architecture

```text
Feed
 |-- NewPostsBanner
 |-- VirtualList -> PostCard -> (Header, Body, Media, Actions)
 |-- Sentinel (observer) -> loadMore()
store: entities by id, ordered ids, cursor, status
```

## Server API

```text
GET /feed?cursor&limit -> { items, nextCursor }
POST /posts/{id}/like   DELETE /posts/{id}/like
```

## Merging pages

```js
function merge(ids, page) {
  const seen = new Set(ids);
  return [...ids, ...page.map((p) => p.id).filter((id) => !seen.has(id))];
}
console.log(merge(['a', 'b'], [{ id: 'b' }, { id: 'c' }]).join());   // -> a,b,c
```

## Visible range

```js
const range = (scrollTop, view, row, total, over = 2) => [
  Math.max(0, Math.floor(scrollTop / row) - over),
  Math.min(total - 1, Math.ceil((scrollTop + view) / row) - 1 + over),
];
console.log(range(1000, 600, 100, 500).join('..'));   // -> 8..17
```

Variable heights need measurement and an estimate for unmeasured items.

## Optimistic like

Update at once, send the request, revert and tell the user if it fails. Prefer explicit like and unlike calls to a toggle, so retries are safe.

## Performance and accessibility

Lazy-load images with width and height set, split heavy widgets, keep focus stable, and give keyboard users a way to get past an endless list.

## Common mistakes

- - Offset paging.
- - A scroll event handler doing work on every pixel.
- - Losing scroll position on back navigation.
- - Images without dimensions.
- - No end-of-feed or error state.

## Interview questions

**1. How implement infinite scroll?**
An intersection observer on a sentinel requests the next cursor page, guarded against concurrent loads, with end and error states.

**2. Why virtualise, and what does it cost?**
It bounds DOM and memory; costs are measurement complexity and trouble with find-in-page and accessibility.

**3. How restore scroll on back?**
Keep loaded data and position in memory or session storage and restore before paint.

**4. How show new posts?**
Fetch or receive them but insert only when the user asks or is at the top.

**5. How handle a failed like?**
Roll back the optimistic change and show an unobtrusive message with retry.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let loading = false, calls = 0;
const loadMore = () => { if (loading) return; loading = true; calls++; };
loadMore(); loadMore(); loadMore();
console.log(calls);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
```

The guard stops repeated observer callbacks from requesting the same page.
