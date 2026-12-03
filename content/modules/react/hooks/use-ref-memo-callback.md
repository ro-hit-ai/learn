# useRef, useMemo and useCallback

Three hooks for remembering things between renders without necessarily re-rendering.

## Mental model

`useRef` is a **pocket**: put something in, take it out later, and nobody notices when it changes. `useMemo` is a **sticky note with the answer** to a hard sum, redone only when the inputs change. `useCallback` is keeping the **same phone number** so people who saved it don't think you are someone new.

## useRef

```jsx
const inputRef = useRef(null);
useEffect(() => inputRef.current.focus(), []);
return <input ref={inputRef} />;
```

`ref.current` is mutable and **changing it does not re-render**. Also used for timer ids and previous values. Don't read or write it during rendering.

## useMemo

```jsx
const visible = useMemo(() => expensiveFilter(items, query), [items, query]);
```

## useCallback

```jsx
const remove = useCallback((id) => setItems((list) => list.filter((i) => i.id !== id)), []);
```

`useCallback(fn, deps)` is `useMemo(() => fn, deps)`.

## When do they help?

A child wrapped in `React.memo` skips re-rendering when its props are the same. A new function or object each render defeats that, so memoise what you pass down.

```jsx
const Row = memo(function Row({ item, onRemove }) { ... });
```

## Don't overdo it

Memoisation costs memory and readability. Measure with React DevTools Profiler first. Correctness must never depend on it.

## Common mistakes

- Using a ref for data that should appear on screen.
- Reading `ref.current` during render.
- Wrong or missing dependencies, giving stale results.
- Wrapping everything in `useMemo` without measuring.
- `useCallback` for a child that is not memoised, which gains nothing.

## Interview questions

**1. Difference between useRef and useState?**
Updating state re-renders; updating ref.current does not.

**2. What does useMemo do?**
Caches a computed value until its dependencies change.

**3. What does useCallback do?**
Returns the same function instance until dependencies change.

**4. What is React.memo?**
A wrapper that skips re-rendering a component when its props are shallowly equal.

**5. When should you avoid memoising?**
When the work is cheap or props change every time; it only adds complexity.

## Key points

- Refs: mutable, silent, great for DOM nodes and ids.
- useMemo caches values, useCallback caches functions.
- They pair with React.memo.
- Measure before optimising.
