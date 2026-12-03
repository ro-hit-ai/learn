# useReducer and state design

When state has many ways to change, collect the logic in one function: a **reducer**.

## Mental model

A reducer is a **bank teller**. Components don't reach into the vault; they hand over a slip ("deposit 50"). The teller applies the rules and hands back a **new** statement. All rules live at one counter.

## Shape

```js
function reducer(state, action) {
  switch (action.type) {
    case 'added':
      return [...state, { id: action.id, text: action.text, done: false }];
    case 'toggled':
      return state.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
    case 'deleted':
      return state.filter((t) => t.id !== action.id);
    default:
      throw new Error(`Unknown action ${action.type}`);
  }
}
```

```jsx
const [todos, dispatch] = useReducer(reducer, []);
dispatch({ type: 'added', id: crypto.randomUUID(), text: 'Learn reducers' });
```

## Rules

A reducer must be **pure**: no requests, timers, random values or mutation. Generate ids before dispatching.

## With context

Put `state` and `dispatch` in two contexts and any component can read or act without drilling. `dispatch` never changes identity.

## State design

- Group values that change together.
- Avoid contradictions: one `status: 'idle' | 'sending' | 'sent'` beats `isSending` and `isSent`.
- Don't store what you can derive.
- Avoid deep nesting.

## Common mistakes

- Mutating state (`state.push`) and returning the same reference.
- Side effects inside the reducer.
- Forgetting the default case.
- Doing the update logic in components as well as the reducer.
- Many booleans that can all be true at once.

## Interview questions

**1. What is a reducer?**
A pure function taking the current state and an action and returning the next state.

**2. When prefer useReducer over useState?**
With complex or related state and many kinds of updates.

**3. Why must reducers be pure?**
React may call them twice and relies on new references to detect change.

**4. What is an action?**
An object describing what happened, usually with a type and data.

**5. Why is dispatch safe to pass around?**
Its identity is stable across renders.

## Key points

- (state, action) returns new state.
- Pure, immutable, with a default case.
- Reducer plus context scales well.
- Model states so impossible combinations can't exist.
