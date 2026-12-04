# Build: infinite scroll

## 5-minute revision card

**Key rules**

- One request in flight at a time.
- Stop when there is no next cursor.
- Disconnect the observer in cleanup.
- Show errors with a retry.
- Keep a button for people who cannot rely on scrolling.

**3 gotchas**

- The observer may fire repeatedly while loading.
- Offset paging duplicates items when data changes.
- The footer becomes unreachable.

**3 interview one-liners**

- *Sentinel?* An element at the end whose visibility triggers loading.
- *Why cursors?* Stable paging while data changes.
- *Guard against doubles?* A ref set while loading.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

A **conveyor restaurant**: when the last plate nears your seat, one order goes to the kitchen, never two for the same plate.

## Flow

```text
sentinel visible -> busy? no -> load(cursor) -> append -> cursor = next
                                 next == null -> "No more items"
                                 failure      -> "Retry"
```

## The guard

```js
let busy = false; let calls = 0;
async function load() { if (busy) return; busy = true; calls++; await null; busy = false; }
Promise.all([load(), load(), load()]).then(() => console.log(calls));   // -> 1
```

A state flag updates too late for two events in the same tick; a ref is immediate.

## Common mistakes

- - Observer recreated without disconnecting.
- - No end condition.
- - Losing position on back navigation.
- - Unbounded DOM growth.
- - Errors that loop forever.

## Interview questions

**1. Why IntersectionObserver over scroll events?**
The browser reports visibility efficiently without work on every scroll.

**2. How avoid duplicate requests?**
A ref marking in-flight requests and a cursor check.

**3. When is pagination better?**
When users need to return to positions, compare or reach the footer.

**4. How handle very long lists?**
Virtualise the rendered rows.

**5. What about errors?**
Stop auto loading and offer retry.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const seen = new Set();
const add = (page) => page.forEach((x) => seen.add(x));
add([1, 2, 3]); add([3, 4]);
console.log(seen.size, [...seen].join(''));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
4 1234
```

Keying by id removes overlap between pages.
