# State architecture: server vs client

## 5-minute revision card

**Key rules**

- Server data is a cache, not your state.
- Put shareable view state in the URL.
- Keep state local until it must be shared.
- Derive values instead of storing them.
- Choose a library for a problem you have.

**3 gotchas**

- Copying fetched data into a global store and letting it go stale.
- Context for rapidly changing values.
- Contradictory boolean flags.

**3 interview one-liners**

- *Four kinds?* Server, global client, local UI and URL state.
- *Why a status field?* It makes impossible combinations impossible.
- *Context is for?* Passing values deeply, not high-frequency updates.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Think of **where a piece of paper lives**: your pocket (local), the office noticeboard (global), the address on the envelope (URL), or a photocopy of the bank's records (server cache).

## Decide

```text
comes from the server?           -> query cache
should a link reproduce it?      -> URL
needed by one component subtree? -> local state (lift as needed)
needed app-wide and client only? -> context or a store
computable from the above?       -> do not store it
```

## Avoiding impossible states

```js
const impossible = { loading: true, error: 'x', data: [] };
const states = ['idle', 'loading', 'error', 'success'];
console.log(Boolean(impossible.loading && impossible.error), states.length);   // -> true 4
```

## Derive

```js
const items = [{ price: 2, qty: 3 }, { price: 5, qty: 1 }];
console.log(items.reduce((s, i) => s + i.price * i.qty, 0));   // -> 11
```

## Common mistakes

- - One global store for everything.
- - Storing derived totals.
- - Filters that vanish on refresh.
- - Fetch results duplicated in several places.
- - Prop drilling avoided by globalising everything.

## Interview questions

**1. How do you decide where state lives?**
By its source and consumers: server cache, URL, local or shared client state, and derivation where possible.

**2. Why treat server data differently?**
It is owned elsewhere, can become stale and needs caching, revalidation and request status.

**3. What are the limits of context?**
Every consumer re-renders when the value changes; it has no selectors.

**4. When add a state library?**
When shared client state is complex or frequently updated and built-ins become awkward.

**5. What is an anti-pattern here?**
Syncing one state into another with effects.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let items = [1, 2, 3];
let count = items.length;
items = [...items, 4];
console.log(count, items.length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 4
```

The stored count went stale. Computing it from the list cannot disagree.
