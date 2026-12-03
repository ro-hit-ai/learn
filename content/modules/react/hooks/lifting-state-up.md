# Lifting state up

When two components need the same changing value, neither should own it. Move it up to their closest common parent.

## Mental model

State is a **shared family calendar**. If each person keeps a private copy, they drift apart. Hang **one** calendar in the hallway (the common parent): everyone reads it, and anyone who wants a change asks the person who holds the pen.

## The steps

1. Remove the state from the child.
2. Add it to the closest common parent.
3. Pass the **value** down as a prop.
4. Pass a **function** down so the child can request a change.

```jsx
function SearchBox({ query, onQueryChange }) {
  return <input value={query} onChange={(e) => onQueryChange(e.target.value)} />;
}

function Results({ query, items }) {
  const shown = items.filter((i) => i.toLowerCase().includes(query.toLowerCase()));
  return <ul>{shown.map((i) => <li key={i}>{i}</li>)}</ul>;
}

function App() {
  const [query, setQuery] = useState('');
  return (
    <>
      <SearchBox query={query} onQueryChange={setQuery} />
      <Results query={query} items={['Chai', 'Coffee', 'Lassi']} />
    </>
  );
}
```

## Derive, don't duplicate

`shown` is **calculated during render** from `query` and `items`. Storing it in state as well would create two sources of truth that can disagree.

## How high?

Only as high as needed. State that one component uses should stay in that component. Lifting everything to the top causes unnecessary re-renders and prop drilling (Context, later, helps with that).

## Common mistakes

- Keeping a copy of the same data in two components.
- Storing derived values (filtered list, totals) in state.
- Lifting state to the root "just in case".
- Passing the state value but forgetting the setter callback.
- Copying a prop into state with `useState(props.value)` and expecting it to follow changes.

## Interview questions

**1. What does lifting state up mean?**
Moving state to the closest common ancestor of the components that need it, and passing it down as props.

**2. How does the child change lifted state?**
By calling a callback the parent passed down.

**3. What is a single source of truth?**
Each piece of data is owned in exactly one place; everything else reads or derives from it.

**4. When should a value not be state?**
When it can be computed from existing props or state during render.

**5. What is a drawback of lifting state too high?**
More components re-render and props must be drilled through layers.

## Key points

- Shared data lives in the common parent.
- Value down, callback up.
- Derive instead of storing.
- Keep state as local as possible.
