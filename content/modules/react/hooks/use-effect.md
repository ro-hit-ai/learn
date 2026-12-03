# useEffect and cleanup

Rendering should only calculate JSX. **Effects** are for synchronising with things outside React: timers, subscriptions, the document title, a server.

## Mental model

An effect is a **subscription to the outside world**. After React updates the screen it "plugs in" your effect. Before plugging in again (or when the component leaves) it runs your **cleanup**, which "unplugs". Every plug needs a matching unplug.

## Shape

```jsx
useEffect(() => {
  // setup
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);   // cleanup
}, [tick]);                          // dependencies
```

## Dependencies

| Written | Runs |
|---|---|
| no array | after every render |
| `[]` | after the first render (cleanup on unmount) |
| `[a, b]` | after the first render and whenever `a` or `b` change |

List **every** prop, state or component variable the effect reads. React compares them with `Object.is`.

## Cleanup

Cleanup runs before the next effect and on unmount: clear timers, remove listeners, abort requests, close connections.

## Strict Mode

In development React mounts, unmounts and mounts again, so effects run twice. If something breaks, your cleanup is incomplete.

## You might not need an effect

- Calculating from props/state: do it during render.
- Responding to a click: do it in the event handler.
- Resetting state when a prop changes: use a `key`.

## Infinite loops

An effect that sets state which is in its own dependencies runs forever. Objects and functions created during render are new every time, so as dependencies they re-trigger the effect.

## Common mistakes

- Leaving out dependencies, which reads stale values.
- No cleanup, so intervals and listeners pile up.
- Making the effect callback `async` (it would return a promise instead of a cleanup).
- Using effects to compute derived data.
- Putting a new object or function in the dependency array and looping.

## Interview questions

**1. What is useEffect for?**
Synchronising a component with external systems after rendering.

**2. When does the cleanup function run?**
Before the effect runs again and when the component unmounts.

**3. What does an empty dependency array mean?**
The effect runs after the initial mount only.

**4. Why do effects run twice in development?**
Strict Mode remounts components to reveal missing cleanup.

**5. What is a stale closure in an effect?**
The effect captured old values because a dependency was omitted.

## Key points

- Effects synchronise with the outside world.
- Declare all dependencies.
- Always clean up.
- Prefer rendering and event handlers when possible.
