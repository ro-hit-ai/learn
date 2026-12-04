# Compound components

## 5-minute revision card

**Key rules**

- Related parts share state through context.
- The parent owns the state; parts read and request changes.
- Fail clearly when a part is used outside its parent.
- Support controlled use when callers need it.
- Keep semantics in the parts.

**3 gotchas**

- A new context value object every render re-renders all consumers.
- Relying on child order or cloneElement.
- Two instances sharing ids.

**3 interview one-liners**

- *Compound component?* Parts that cooperate, like select and option.
- *Why context?* Any nesting depth works.
- *useId?* Stable unique ids for labelling.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **board game box**: the pieces are separate and you arrange them, but they all follow the same rule book that came in the box.

## Shape

```text
<Menu>            owns open state
  <Menu.Button/>  toggles
  <Menu.List>     shows when open
    <Menu.Item/>
```

## Guarded context

```jsx
import { createContext, useContext } from 'react';
const Ctx = createContext(null);
export function useMenu() {
  const value = useContext(Ctx);
  if (!value) throw new Error('Menu parts must be inside <Menu>');
  return value;
}
```

## Unique ids

`useId()` gives each instance its own ids for `aria-controls` and `aria-labelledby`.

```js
const make = () => { let n = 0; return () => `id-${++n}`; };
const next = make();
console.log(next(), next());   // -> id-1 id-2
```

## Common mistakes

- - Passing everything as one giant props object instead.
- - Using cloneElement to inject props.
- - No error outside the provider.
- - Hard-coded ids.
- - Exposing internal setters as public API.

## Interview questions

**1. What are compound components?**
A set of components that share implicit state so users compose them freely.

**2. Why not configure with props?**
Composition handles custom layouts without an ever-growing prop list.

**3. How do parts communicate?**
Through a context provided by the parent.

**4. How support controlled mode?**
Accept value and onChange, falling back to internal state.

**5. What accessibility must you keep?**
Roles, relationships, keyboard behaviour and unique ids.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
import { createContext, useContext } from 'react';

const Level = createContext(0);

function Show() { console.log('level', useContext(Level)); return null; }

export default function App() {
  return (
    <>
      <Show />
      <Level.Provider value={1}>
        <Show />
        <Level.Provider value={2}><Show /></Level.Provider>
      </Level.Provider>
    </>
  );
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
level 0
level 1
level 2
```

Each consumer reads the nearest provider above it, or the default when there is none.
