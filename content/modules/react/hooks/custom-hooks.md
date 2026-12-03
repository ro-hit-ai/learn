# Custom hooks

When two components repeat the same state and effect code, move it into a function whose name starts with `use`.

## Mental model

A custom hook is a **recipe card**, not a shared pot. Every component that follows the recipe cooks its **own** dish. What is shared is the method, not the state.

## Extracting

```jsx
function useOnlineStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}
```

## Rules

- The name starts with `use`.
- Call hooks only at the top level of components or hooks.
- A hook may use other hooks.

## Return shape

One value: return it. A pair like state: return an array. Several named things: return an object.

## Persisting state

```jsx
function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved === null ? initial : JSON.parse(saved);
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}
```

Passing a function to `useState` runs the expensive initial read only once.

This app's own `useApi` and `useDebouncedCallback` (in `client/src/hooks`) are worth reading.

## Common mistakes

- Naming it without `use`, so lint rules can't check it.
- Expecting two components using the hook to share state.
- Creating a hook that is really just a plain function.
- Returning new objects every render and using them as dependencies.
- Reading localStorage on every render instead of lazily.

## Interview questions

**1. What is a custom hook?**
A function starting with "use" that composes other hooks to reuse stateful logic.

**2. Do components using the same hook share state?**
No. Each call has its own state; use context or a store to share.

**3. What are the rules of hooks?**
Call them only at the top level and only from components or other hooks.

**4. Why does the name matter?**
It tells React tooling the function follows hook rules.

**5. What is lazy initial state?**
Passing a function to useState so the initial value is computed only on the first render.

## Key points

- `useSomething` wraps reusable logic.
- State is per component.
- Keep the API small and clear.
- Clean up inside the hook.
