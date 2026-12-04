# TanStack Query in depth

## 5-minute revision card

**Key rules**

- The query key identifies the data, including every variable.
- Stale data is shown while it refetches.
- Invalidate after mutations.
- Retries and refetch on focus are defaults: know them.
- Use a fresh client in each test.

**3 gotchas**

- A variable used by the query function but missing from the key.
- Creating the QueryClient inside render.
- Optimistic updates with no rollback.

**3 interview one-liners**

- *staleTime vs gcTime?* How long data counts as fresh versus how long unused data is kept.
- *isPending vs isFetching?* No data yet versus a request in flight.
- *Why keys are arrays?* To compose and match them hierarchically.

---

**Track:** Senior · **Level:** CORE. Tested here with TanStack Query 5.

## Mental model

A **smart assistant** who keeps copies of documents, hands you the copy at once, quietly checks for a newer version and tells everyone who holds that document.

## Life of a query

```text
mount -> cache hit? show it -> stale? refetch in background -> update all subscribers
unused -> kept for gcTime -> removed
```

## Basics

```jsx
import { useQuery } from '@tanstack/react-query';
export function Todos({ filter }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ['todos', filter],
    queryFn: () => fetch(`/api/todos?filter=${filter}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    staleTime: 30_000,
  });
  if (isPending) return <p>Loading</p>;
  if (isError) return <p>Failed</p>;
  return <ul>{data.map((t) => <li key={t.id}>{t.title}</li>)}</ul>;
}
```

`fetch` does not throw on HTTP errors, so check `ok`.

## Mutations

`useMutation` with `onSuccess: () => client.invalidateQueries({ queryKey: ['todos'] })`.

## Optimistic update

```text
onMutate: cancel queries, snapshot, write the guess
onError:  restore the snapshot
onSettled: invalidate
```

## Common mistakes

- - Storing query data again in useState.
- - Disabling all refetching without reason.
- - Keys that collide.
- - Not throwing on HTTP errors.
- - Sharing one client between tests.

## Interview questions

**1. What does a query library solve?**
Caching, deduplication, background refresh, request states, retries and invalidation for server data.

**2. Explain staleTime.**
The period data is considered fresh and will not refetch on mount or focus.

**3. How refresh after a change?**
Invalidate matching keys, or write the returned data into the cache.

**4. How do optimistic updates work?**
Snapshot, apply the change locally, roll back on error and revalidate when settled.

**5. How are duplicate requests avoided?**
Components using the same key share one in-flight request and cache entry.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const key = (k) => JSON.stringify(k, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
console.log(key(['todos', { a: 1, b: 2 }]) === key(['todos', { b: 2, a: 1 }]));
console.log(key(['todos', 1]) === key([1, 'todos']));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true
false
```

Query keys are compared by structure: object property order does not matter, array order does.
