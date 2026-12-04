# Redux Toolkit in depth

## 5-minute revision card

**Key rules**

- One store; state changes only through actions.
- Reducers are pure; Immer allows mutation syntax inside them.
- Select the smallest data a component needs.
- Memoise derived selectors that create new references.
- Create a new store per test.

**3 gotchas**

- A selector returning a new array every call re-renders constantly.
- Non-serialisable values in state.
- Both mutating the draft and returning a value.

**3 interview one-liners**

- *createSlice gives?* Reducer and action creators together.
- *Why selectors?* Components subscribe to just what they read.
- *Thunk?* A function action for async logic.

---

**Track:** Senior · **Level:** CORE. Tested here with Redux Toolkit 2.

## Mental model

A **company ledger**: nobody edits the book directly; you submit a slip (action), one clerk (reducer) writes the new page, and those who care about that line are told.

## Flow

```text
component -> dispatch(action) -> reducer -> new state -> selectors -> components
```

## A slice

```jsx
import { createSlice, configureStore } from '@reduxjs/toolkit';
const cart = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: { added: (s, a) => { s.items.push(a.payload); } },
});
export const { added } = cart.actions;
export const makeStore = () => configureStore({ reducer: { cart: cart.reducer } });
```

`push` is safe here because Immer produces an immutable result.

## Selectors

```js
const select = (s) => s.items.filter((i) => i > 1);
const state = { items: [1, 2] };
console.log(select(state) === select(state));   // -> false
```

Wrap such selectors with `createSelector`.

## Server data

RTK Query offers caching similar to a query library.

## Common mistakes

- - Putting form keystrokes in the global store.
- - Selecting the whole state.
- - Side effects in reducers.
- - One enormous slice.
- - Sharing a store between tests.

## Interview questions

**1. Why Redux Toolkit over hand-written Redux?**
It removes boilerplate, includes good defaults, Immer, thunks and dev checks.

**2. When is Redux worth it?**
Large shared client state with complex updates, needing predictability and tooling.

**3. How does useSelector decide to re-render?**
It compares the selected value by reference after each action.

**4. What does createSelector do?**
Memoises derived data based on input selectors.

**5. Where does async work go?**
Thunks, listener middleware or RTK Query, never reducers.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const reducer = (state = { n: 0 }, a) => (a.type === 'inc' ? { n: state.n + 1 } : state);
const s0 = reducer(undefined, { type: '@@init' });
const s1 = reducer(s0, { type: 'other' });
const s2 = reducer(s1, { type: 'inc' });
console.log(s0 === s1, s1 === s2, s2.n);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false 1
```

Unknown actions must return the same reference; real changes create a new object.
