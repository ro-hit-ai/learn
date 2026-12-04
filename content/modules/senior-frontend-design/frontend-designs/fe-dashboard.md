# Frontend design: dashboard

## 5-minute revision card

**Key rules**

- Each widget loads and fails on its own.
- Share identical requests.
- Filters belong in the URL.
- Pause refresh when hidden.
- Offer a table or summary for every chart.

**3 gotchas**

- One failed request blanking the page.
- Ten widgets requesting the same data.
- Polling for ever in background tabs.

**3 interview one-liners**

- *Request deduplication?* One in-flight promise per key.
- *Why filters in the URL?* Shareable and survives reload.
- *Too many points?* Aggregate or downsample before drawing.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **car instrument panel**: each gauge works alone; a broken fuel gauge must not black out the speedometer.

## Architecture

```text
FilterBar (state in URL)
   |
Grid -> Widget (ErrorBoundary, Skeleton) -> useQuery(key) -> query cache -> API
```

## Data strategy

| Need | Choice |
|---|---|
| changes rarely | fetch on filter change |
| near live | polling with visibility pause |
| live stream | server-sent events or sockets |

## Sharing requests

```javascript
const inflight = new Map();
let calls = 0;
const get = (key) => inflight.get(key) ?? inflight.set(key, Promise.resolve(++calls)).get(key);
await Promise.all([get('sales'), get('sales')]);
console.log(calls);   // -> 1
```

## Downsampling

```js
const bucket = (xs, size) => Array.from({ length: Math.ceil(xs.length / size) }, (_, i) => Math.max(...xs.slice(i * size, (i + 1) * size)));
console.log(bucket([1, 9, 2, 3, 8, 1], 3).join());   // -> 9,8
```

Keeping the maximum preserves spikes that an average would hide.

## Rendering

SVG for modest numbers of marks; canvas for very many. Defer widgets below the fold.

## Common mistakes

- - One global loading spinner.
- - Filter state lost on refresh.
- - Colour as the only distinction.
- - Re-rendering every widget on each tick.
- - No time zone or "last updated" label.

## Interview questions

**1. How structure data fetching?**
Per-widget queries through a shared cache that dedupes, caches and refreshes by policy.

**2. How keep it fast with many widgets?**
Lazy render offscreen, split code, memoise and aggregate on the server.

**3. How handle partial failure?**
Error boundaries and per-widget retry, with stale data clearly marked.

**4. Polling or push?**
Push when updates are frequent and latency matters; polling is simpler otherwise.

**5. How make charts accessible?**
Text summaries, data tables, sufficient contrast, labels and keyboard access to details.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const p = new URLSearchParams({ range: '7d' });
p.set('team', 'a b');
console.log(p.toString());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
range=7d&team=a+b
```

URLSearchParams encodes spaces as plus signs in query strings.
