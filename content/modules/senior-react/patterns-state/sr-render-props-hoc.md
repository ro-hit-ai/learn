# Render props and higher-order components

## 5-minute revision card

**Key rules**

- A render prop passes data to a function that returns UI.
- A HOC takes a component and returns a new one.
- Create HOCs outside render.
- Pass through unrelated props.
- Prefer a custom hook for sharing logic.

**3 gotchas**

- Applying a HOC inside a component remounts the child every render.
- Prop name collisions between wrappers.
- An inline render function defeats memo.

**3 interview one-liners**

- *HOC example?* withAuth(Page).
- *Render prop use today?* When the owner must control what is drawn per item, as in virtualised lists.
- *Why hooks replaced many?* Same reuse without extra tree layers.

---

**Track:** Senior · **Level:** CORE. You will meet both in older code and libraries.

## Mental model

A render prop is **handing a chef ingredients and asking how you want them served**. A HOC is **gift wrapping** a component to give it extra powers.

## Three ways to share the same logic

```text
HOC:          const Page = withUser(Profile)
render prop:  <User>{(user) => <Profile user={user} />}</User>
hook:         const user = useUser()
```

## Plain functions first

```js
const withLog = (fn) => (...args) => `[${fn.name}] ${fn(...args)}`;
function greet(n) { return 'hi ' + n; }
console.log(withLog(greet)('Asha'));   // -> [greet] hi Asha
```

## A careful HOC

```jsx
export function withTitle(Wrapped, title) {
  function WithTitle(props) { return <section aria-label={title}><Wrapped {...props} /></section>; }
  WithTitle.displayName = `withTitle(${Wrapped.displayName || Wrapped.name})`;
  return WithTitle;
}
```

## Common mistakes

- - HOCs created during render.
- - Losing refs and display names.
- - Deeply nested wrappers.
- - Hidden injected props.
- - Using these where a hook is clearer.

## Interview questions

**1. What is a higher-order component?**
A function that takes a component and returns an enhanced component.

**2. What is a render prop?**
A prop that is a function the component calls to decide what to render.

**3. How do hooks compare?**
They share stateful logic directly, without wrapper components or prop collisions.

**4. When is a render prop still good?**
When a component controls layout or iteration and the caller controls item rendering.

**5. Name a HOC in use today.**
React.memo, which wraps a component to add memoisation.

## Predict the output

This component is rendered once, **without** Strict Mode. Write down the console output **before** scrolling to the end.

```jsx
function withTag(Wrapped, tag) {
  return function Tagged(props) { console.log('wrap', tag); return <Wrapped {...props} />; };
}
function Base() { console.log('base'); return null; }
const Both = withTag(withTag(Base, 'inner'), 'outer');

export default function App() {
  return <Both />;
}
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
wrap outer
wrap inner
base
```

The last wrapper applied is the outermost component, so it renders first.
