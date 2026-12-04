# Next.js: SSR, SSG and streaming

## 5-minute revision card

**Key rules**

- Static pages are produced ahead of requests.
- Dynamic pages are rendered per request.
- Revalidation refreshes static output on a schedule or on demand.
- Streaming sends the shell first and fills slow parts later.
- Caching defaults change between versions: read the docs for yours.

**3 gotchas**

- Reading cookies or headers makes a route depend on the request.
- A slow await at the top of a page blocks everything below it.
- Server and client output must match during hydration.

**3 interview one-liners**

- *SSG fits?* Content that is the same for everyone and changes rarely.
- *loading.js?* A route-level Suspense fallback.
- *Hydration?* Attaching React behaviour to server HTML.

---

**Track:** Senior · **Level:** CORE. Next.js is a separate install; the practice models streaming with Suspense so it runs here.

## Mental model

**Printing a newspaper** (static), **cooking to order** (dynamic), and **bringing the bread while the main is still on the stove** (streaming).

## Choosing

```text
same for all, rarely changes     -> static
same for all, changes sometimes  -> static + revalidate
depends on the user or request   -> dynamic
a slow section on a fast page    -> wrap it in Suspense and stream
```

## App router files

```text
app/layout.jsx          shared frame
app/page.jsx            /
app/blog/[slug]/page.jsx   /blog/anything
app/blog/loading.jsx    fallback while the segment loads
app/blog/error.jsx      error boundary (client component)
```

## A page that streams

```jsx
import { Suspense } from 'react';
async function Slow({ load }) { const items = await load(); return <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>; }
export default function Page({ load }) {
  return <><h1>Dashboard</h1><Suspense fallback={<p>Loading</p>}><Slow load={load} /></Suspense></>;
}
```

In the app router `params` is a promise in current versions: `const { slug } = await params;`.

## Parallel, not serial

```js
const wait = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
Promise.all([wait(20, 'a'), wait(5, 'b')]).then((v) => console.log(v.join()));   // -> a,b
```

## Common mistakes

- - Rendering per request what could be static.
- - Request waterfalls.
- - Browser-only values during server render.
- - Assuming old caching defaults.
- - Secrets in variables exposed to the client.

## Interview questions

**1. SSR, SSG and CSR?**
Rendering per request, ahead of time, or in the browser, trading freshness, cost and first paint.

**2. What is incremental regeneration?**
Serving static output and rebuilding it after a period or an explicit invalidation.

**3. How does streaming help?**
The user sees the shell and fast parts before slow data resolves.

**4. What causes hydration mismatches?**
Differences between server and client render such as time, randomness or window checks.

**5. How avoid waterfalls?**
Start independent requests together or move slow ones behind separate boundaries.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const log = [];
async function page() { log.push('shell'); const slow = Promise.resolve().then(() => log.push('slow data')); log.push('fallback'); await slow; log.push('filled'); }
page().then(() => console.log(log.join(' > ')));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
shell > fallback > slow data > filled
```

Synchronous work, including the fallback, happens before the pending data callback runs.
