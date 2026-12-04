# Error boundaries

## 5-minute revision card

**Key rules**

- Boundaries are class components today.
- getDerivedStateFromError chooses the fallback.
- componentDidCatch reports.
- They do not catch event handler or most async errors.
- Reset by changing state or key.

**3 gotchas**

- An error in the boundary's own fallback goes to the parent boundary.
- A single boundary at the root blanks the whole app.
- Retrying without changing the cause fails again.

**3 interview one-liners**

- *What is caught?* Errors thrown while rendering, in lifecycles and constructors below the boundary.
- *Handler errors?* Use try and catch, then set state.
- *Reset trick?* Change the boundary's key.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **watertight door**: a flood in one compartment shuts that door and shows a sign; the rest of the ship keeps sailing.

## A boundary

```jsx
import { Component } from 'react';
export class Boundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.warn('report', error.message, info.componentStack); }
  render() {
    if (this.state.error) {
      return <div role="alert">Something broke. <button onClick={() => this.setState({ error: null })}>Try again</button></div>;
    }
    return this.props.children;
  }
}
```

## Coverage

```text
render / lifecycle error below  -> caught
event handler                   -> not caught
setTimeout / promise callback   -> not caught (unless rethrown during render)
server rendering                -> handled differently
```

## Placement

Around routes, around independent widgets, and around anything that reads remote data.

## Async into render

```js
let error = null;
try { setTimeout(() => {}, 0); } catch (e) { error = e; }
console.log(error);   // -> null
```

The surrounding try finished long before the callback would run: the same reason boundaries cannot see timer errors.

## Common mistakes

- - Showing raw error messages to users.
- - Swallowing errors without reporting.
- - Expecting handler errors to be caught.
- - No way to recover.
- - Wrapping every tiny element.

## Interview questions

**1. What is an error boundary?**
A component that catches errors thrown while rendering its subtree and shows a fallback instead.

**2. Can you write one with hooks?**
Not with built-in hooks today; use a class or a library that wraps one.

**3. How do you handle an error in an event handler?**
Catch it there, update state to show the problem, or rethrow it during render.

**4. Where do you put boundaries?**
At route level and around independently failing sections.

**5. How do you reset?**
Clear the error state, change a key, or reset when inputs such as the route change.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const run = () => { try { return Promise.reject(new Error('x')); } catch { return 'caught'; } };
const out = run();
console.log(typeof out);
out.catch((e) => console.log('later', e.message));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
object
later x
```

The try block returned a promise without throwing, so its rejection is only seen by a handler attached to the promise.
