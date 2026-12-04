# Memoization judgment (and the compiler)

## 5-minute revision card

**Key rules**

- memo skips a render when props are shallow-equal.
- useMemo caches a value; useCallback caches a function.
- A new object or function prop defeats memo.
- Memoise for measured cost or referential stability.
- Code must still be correct without it.

**3 gotchas**

- Inline objects passed to a memoised child.
- Missing dependencies giving stale values.
- Treating useMemo as a guarantee.

**3 interview one-liners**

- *useCallback is?* useMemo for a function.
- *Does memo deep compare?* No, shallow by default.
- *React Compiler?* A build step that adds fine-grained memoisation automatically to code that follows the rules of React.

---

**Track:** Senior · **Level:** CORE. The compiler is a separate build tool and is **not run** in this lesson.

## Mental model

Keeping **yesterday's answer on a sticky note** saves work only if the question is literally the same and checking is cheaper than solving.

## Reference equality

```js
console.log(Object.is({}, {}), Object.is('a', 'a'), Object.is([1], [1]));   // -> false true false
```

## Broken and fixed

```jsx
import { memo, useCallback } from 'react';
const Row = memo(function Row({ onPick }) { return <button onClick={onPick}>pick</button>; });
export function Broken() { return <Row onPick={() => {}} />; }
export function Fixed() { const pick = useCallback(() => {}, []); return <Row onPick={pick} />; }
```

## Decide

| Situation | Action |
|---|---|
| cheap component | leave it |
| measured slow subtree | memo it and stabilise props |
| value used as effect dependency | memoise for stability |
| state too high | move it instead |

## Compiler

With the compiler enabled, much manual `useMemo` and `useCallback` becomes unnecessary, provided components are pure. Check your project's setup before removing existing ones.

## Common mistakes

- - Memo with `children` that change every render.
- - Dependencies that are objects created in render.
- - Memoising everything for safety.
- - Using memoisation to patch an effect loop without understanding it.
- - Never measuring.

## Interview questions

**1. When does React.memo help?**
When the component is expensive and often receives equal props while its parent renders.

**2. Why might it not help?**
Props like inline objects, functions or children change identity every time, or context changes.

**3. What does useMemo guarantee?**
Nothing semantically; it is a performance hint React may discard.

**4. What does the compiler do?**
Analyses components and inserts memoisation automatically where code follows React's rules.

**5. What is the cost of memoisation?**
Memory, comparison time and more complex code with possible stale values.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { memo, useState, useEffect, useMemo } from 'react';

const Item = memo(function Item({ name }) {
  console.log('Item', name);
  return null;
});
const Box = memo(function Box({ style }) {
  console.log('Box');
  return null;
});

export default function App() {
  const [n, setN] = useState(0);
  useEffect(() => { if (n === 0) setN(1); }, [n]);
  console.log('App', n);
  return (<><Item name="a" /><Box style={{ color: 'red' }} /></>);
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
App 0
Item a
Box
App 1
Box
```

`Item` received an equal string and was skipped. `Box` received a new object, so shallow comparison failed.
