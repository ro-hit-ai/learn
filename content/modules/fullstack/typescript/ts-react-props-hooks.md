# TypeScript: React props and hooks

## 5-minute revision card

**Key rules**

- Describe props with a type and destructure them.
- React.ReactNode is the type for anything renderable.
- Let useState infer, and annotate when the start value is not the whole story.
- Type events by element.
- Model reducer actions as a tagged union.

**3 gotchas**

- useState([]) infers a never array.
- A DOM ref starts as null, so check before use.
- Vite builds do not type-check on their own.

**3 interview one-liners**

- *Children type?* React.ReactNode.
- *Empty list state?* useState<Item[]>([]).
- *Actions?* A union discriminated by type.

---

**Track:** 30-day plan, optional TypeScript topic · about 110 minutes. Do the types and interfaces lesson first.

## Mental model

Props are a **contract** between parent and child. TypeScript checks the contract at every call site, before the page ever renders.

## Where types go

```text
 Parent  --- props (checked) --->  Child
 event   --- typed by element -->  handler
 state   --- inferred or given -->  useState<T>
```

## Props

```tsx
type ButtonProps = {
  label: string;
  variant?: 'primary' | 'ghost';
  onClick: () => void;
};

function Button({ label, variant = 'primary', onClick }: ButtonProps) {
  return <button className={variant} onClick={onClick}>{label}</button>;
}

export const ok = <Button label="Save" onClick={() => {}} />;
export const missing = <Button label="Save" />;                    // error TS2741
export const wrong = <Button label="Save" variant="x" onClick={() => {}} />;   // error TS2322
```

## Children

```tsx
import type { ReactNode } from 'react';

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2>{title}</h2>{children}</section>;
}

export const card = <Card title="Hi"><p>Body</p></Card>;
```

## useState

```tsx
import { useState } from 'react';

type User = { name: string };

export function Profile() {
  const [count, setCount] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [items, setItems] = useState([]);
  setCount('1');                                  // error TS2345
  setItems(['a']);                                // error TS2322
  return <button onClick={() => setUser({ name: 'Asha' })}>{count}{user?.name}{items.length}</button>;
}
```

The last error happens because an empty array with no type argument is inferred as `never[]`.

## Events and refs

```tsx
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';

export function Search({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const change = (e: ChangeEvent<HTMLInputElement>) => setQ(e.target.value);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSearch(q);
    input.current?.focus();
  };
  return <form onSubmit={submit}><input ref={input} value={q} onChange={change} /></form>;
}
```

## useReducer

```tsx
import { useReducer } from 'react';

type Action = { type: 'add'; by: number } | { type: 'reset' };

function reducer(state: number, action: Action): number {
  switch (action.type) {
    case 'add': return state + action.by;
    case 'reset': return 0;
  }
}

export function Counter() {
  const [n, dispatch] = useReducer(reducer, 0);
  return <button onClick={() => dispatch({ type: 'add', by: 1 })}>{n}</button>;
}
```

## Common mistakes

- - Typing props as `any`.
- - Forgetting the type argument for empty initial state.
- - Using `!` on a ref instead of checking.
- - Typing events as `any`.
- - Assuming a successful Vite build means no type errors.

## Interview questions

**1. How do you type props?**
With a type or interface describing each prop, used on the destructured parameter.

**2. What type are children?**
React.ReactNode.

**3. When give useState a type argument?**
When the initial value does not show the full type, such as null or an empty array.

**4. How type a DOM ref?**
useRef with the element type and an initial null.

**5. Why tagged unions for actions?**
Each case gets exactly its own payload and missing cases are caught.

## Predict the output

Write your answer down **before** scrolling to the end.

```ts
type Action = { type: 'add'; by: number } | { type: 'reset' };
const reducer = (n: number, a: Action): number => (a.type === 'add' ? n + a.by : 0);
const actions: Action[] = [{ type: 'add', by: 2 }, { type: 'reset' }, { type: 'add', by: 5 }];
console.log(actions.reduce(reducer, 1));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
5
```

The reducer adds 2, resets to 0 and adds 5. Types change nothing about how it runs.
