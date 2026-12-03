# Server state with React Query

Data from a server is not really yours: it can change at any time. **TanStack Query** (React Query) manages fetching, caching and refetching it.

## Mental model

React Query is a **smart pantry**. Each shelf has a label (the query key). Ask for something and it hands you what's on the shelf immediately while checking whether it is stale and restocking in the background. After you change something on the server, you tell it which shelf to **restock**.

## Setup

```bash
npm install @tanstack/react-query
```

```jsx
const queryClient = new QueryClient();

<QueryClientProvider client={queryClient}>
  <App />
</QueryClientProvider>
```

## Reading

```jsx
const { data, isPending, error } = useQuery({
  queryKey: ['todos'],
  queryFn: async () => {
    const res = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5');
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
});
```

The query function must **throw** on failure.

## Keys

The key identifies cached data. Include every variable the request depends on: `['todos', userId, page]`.

## Writing

```jsx
const client = useQueryClient();
const addTodo = useMutation({
  mutationFn: (title) => fetch('/todos', { method: 'POST', body: JSON.stringify({ title }) }),
  onSuccess: () => client.invalidateQueries({ queryKey: ['todos'] }),
});
```

## What you get free

Caching, de-duplicating identical requests, retries, refetch when the window regains focus, loading and error flags. `staleTime` controls how long data counts as fresh.

## Common mistakes

- Copying query data into `useState`.
- Leaving variables out of the query key.
- A query function that swallows errors instead of throwing.
- Forgetting to invalidate after a mutation.
- Creating a new `QueryClient` on every render.

## Interview questions

**1. What is server state?**
Data owned by a server that the client caches and must keep in sync.

**2. What is a query key?**
A unique array identifying a cached query, including its variables.

**3. What does invalidating a query do?**
Marks it stale and refetches it if in use.

**4. What is staleTime?**
How long fetched data is considered fresh before refetching is triggered.

**5. Does React Query replace Redux?**
It replaces storing server data there; local UI state still needs useState, context or a store.

## Key points

- `useQuery` reads, `useMutation` writes.
- Keys include all inputs.
- Invalidate after writes.
- Don't duplicate server data into local state.
