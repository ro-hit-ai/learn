# Fetching data: loading, error and race conditions

Almost every app loads data. Doing it well means handling more than the happy path.

## Mental model

A request is **ordering food by phone**. While waiting you show "preparing" (loading). It arrives (data), the shop apologises (error), or it arrives with nothing in it (empty). If you changed your order meanwhile, you must **refuse the old delivery**.

## The pattern

```jsx
function User({ id }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    async function load() {
      try {
        const res = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setUser(await res.json());
        setLoading(false);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [id]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p role="alert">{error}</p>;
  return <h2>{user.name}</h2>;
}
```

## Race conditions

If `id` changes quickly, an older response can arrive after a newer one and overwrite it. The cleanup aborts (or ignores) the old request.

## Search as you type

Wait until typing pauses (**debounce**) before requesting: set a timeout in the effect and clear it in the cleanup.

## Libraries

Caching, retries and refetching are tedious to write by hand. React Query (next lesson) does them for you.

## Common mistakes

- Not checking `res.ok`.
- Showing stale data after the input changed.
- No error state, so failures look like endless loading.
- Fetching in the component body, which loops.
- Reading `user.name` before the data arrived.

## Interview questions

**1. Why fetch inside useEffect rather than during render?**
Rendering must be pure; a request is a side effect and would repeat on every render.

**2. What is a race condition when fetching?**
Responses arriving out of order so an old one overwrites a newer one.

**3. How do you prevent it?**
Abort the previous request, or set an ignore flag in the cleanup.

**4. Which UI states should a data view handle?**
Loading, error, empty and success.

**5. What is debouncing?**
Delaying an action until input has stopped changing for a short time.

## Key points

- Four states: loading, error, empty, data.
- Check `res.ok`.
- Abort or ignore stale requests in cleanup.
- Debounce search input.
