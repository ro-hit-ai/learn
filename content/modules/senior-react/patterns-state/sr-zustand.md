# Zustand

## 5-minute revision card

**Key rules**

- A store is a hook; no provider is required.
- Select a slice, not the whole store.
- Actions live in the store.
- Use shallow comparison when selecting several fields.
- Reset module stores between tests.

**3 gotchas**

- Selecting a new object each time can loop in version 5.
- A module-level store is shared by every user during server rendering.
- Mutating state instead of calling set.

**3 interview one-liners**

- *set merges?* Shallowly, at the top level.
- *Provider needed?* Not for a single global store.
- *getState?* Reading the store outside components.

---

**Track:** Senior · **Level:** CORE. Tested here with Zustand 5.

## Mental model

A **shared whiteboard in the corridor**: anyone can read the part they care about and write through the markers provided.

## A store

```jsx
import { create } from 'zustand';
export const useBears = create((set) => ({
  bears: 0,
  add: () => set((s) => ({ bears: s.bears + 1 })),
}));
export function Count() { const bears = useBears((s) => s.bears); return <p>{bears}</p>; }
```

## Selecting several values

```text
use two selectors, or wrap one object selector with useShallow
```

## Shallow merge

```js
const merge = (state, patch) => ({ ...state, ...patch });
console.log(JSON.stringify(merge({ a: 1, nested: { x: 1, y: 2 } }, { nested: { x: 9 } })));
// output:
//   {"a":1,"nested":{"x":9}}
```

Nested objects are replaced, not merged.

## Compare

| | context | Zustand | Redux Toolkit |
|---|---|---|---|
| selectors | no | yes | yes |
| boilerplate | low | very low | moderate |
| conventions and tooling | few | some | strong |

## Common mistakes

- - Subscribing to the entire store.
- - Duplicating server data in it.
- - Forgetting test isolation.
- - Replacing nested state by accident.
- - One store for unrelated concerns without structure.

## Interview questions

**1. Why choose Zustand?**
Small API, selector-based subscriptions and no provider for simple global client state.

**2. How avoid extra renders?**
Select narrowly and use shallow comparison for derived objects.

**3. How use it with server rendering?**
Create a store per request and provide it through context.

**4. What does set do?**
Merges the patch into the top level of state and notifies subscribers.

**5. How persist a store?**
With the persist middleware, versioning and migrating stored data.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let state = { a: 1, b: 2 };
const set = (patch) => { state = { ...state, ...patch }; };
const before = state;
set({ a: 1 });
console.log(before === state, state.b);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
false 2
```

A new object is created even for an equal value; subscribers that select `a` see no change, but the whole-state reference differs.
