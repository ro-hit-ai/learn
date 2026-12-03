# Redux Toolkit basics

**Redux** keeps app-wide state in one store. **Redux Toolkit** (RTK) is the official, much shorter way to use it.

## Mental model

It is `useReducer` grown into a **central post office**. Every change is a letter (action) sent through one counter, sorted by the right clerk (slice reducer). Components subscribe only to the mailbox (selector) they care about.

## Install

```bash
npm install @reduxjs/toolkit react-redux
```

## A slice

```js
import { createSlice, configureStore } from '@reduxjs/toolkit';

const cartSlice = createSlice({
  name: 'cart',
  initialState: [],
  reducers: {
    added(state, action) {
      state.push(action.payload);          // safe: Immer makes a new copy
    },
    removed(state, action) {
      return state.filter((i) => i.id !== action.payload);
    },
  },
});

export const { added, removed } = cartSlice.actions;
export const store = configureStore({ reducer: { cart: cartSlice.reducer } });
```

## In React

```jsx
<Provider store={store}><App /></Provider>

const items = useSelector((state) => state.cart);
const dispatch = useDispatch();
dispatch(added({ id: 1, name: 'Chai' }));
```

## Immer

Inside `createSlice` you may "mutate" the draft; Immer produces an immutable update. Either mutate **or** return a new value, not both.

## Async

`createAsyncThunk` handles requests; RTK Query handles server data.

## Is it needed?

Choose it for large apps with a lot of shared, frequently updated client state. Small apps are fine with context and reducers.

## Common mistakes

- Mutating state outside `createSlice`.
- Selecting the whole state, causing extra re-renders.
- Storing form keystrokes in the global store.
- Mutating the draft and returning a value in the same reducer.
- Forgetting the Provider.

## Interview questions

**1. What are Redux's core pieces?**
A single store, actions, reducers, dispatch and selectors.

**2. What is a slice?**
The state, reducers and generated actions for one feature.

**3. Why can you mutate state inside createSlice?**
Immer records the changes on a draft and creates a new immutable state.

**4. How does useSelector avoid re-renders?**
The component re-renders only when the selected value changes.

**5. Redux or Context?**
Context passes values; Redux adds selective subscriptions, devtools and conventions for complex shared state.

## Key points

- One store; change it only by dispatching.
- createSlice writes actions for you.
- Select narrowly.
- Don't add Redux without a reason.
