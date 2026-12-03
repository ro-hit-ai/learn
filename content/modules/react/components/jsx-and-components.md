# JSX and components

A **component** is a function that returns what should appear on screen. A React app is a tree of components.

## Mental model

Components are **LEGO bricks you design yourself**. Each brick is a function. You snap small ones together to make bigger ones, and you can reuse a brick as often as you like. JSX is the picture on the box showing how the bricks fit.

## A component

```jsx
function Welcome() {
  return <h1>Welcome!</h1>;
}

export default function App() {
  return (
    <main>
      <Welcome />
      <Welcome />
    </main>
  );
}
```

Component names **start with a capital letter**. `<welcome />` would be treated as an unknown HTML tag.

## JSX rules

1. **Return one root.** Wrap siblings in a parent or a fragment: `<>...</>`.
2. **Close every tag:** `<img />`, `<input />`, `<br />`.
3. **camelCase attributes:** `className`, `htmlFor`, `onClick`, `tabIndex`.
4. **Curly braces** switch back to JavaScript.

```jsx
const user = { name: 'Asha', avatar: '/a.png' };

function Profile() {
  return (
    <>
      <h2>{user.name.toUpperCase()}</h2>
      <img src={user.avatar} alt={`Photo of ${user.name}`} />
      <p style={{ color: 'teal', fontSize: 14 }}>{2 + 3} new messages</p>
    </>
  );
}
```

`style={{ ... }}` is not special syntax: the outer braces mean "JavaScript", the inner ones are an object.

## Expressions, not statements

Inside `{}` you can put anything that produces a value: variables, calls, ternaries. You cannot put `if` or `for` there. Compute first, then use the result.

## Keep components pure

Given the same inputs, a component should return the same JSX and should not change things outside itself while rendering. React may call it more than once.

## Never define a component inside another

```jsx
function Parent() {
  function Child() { return <input />; }  // new component type every render!
  return <Child />;
}
```

React would treat it as a different component each time and reset its state. Define components at the top level.

## Common mistakes

- Using `class` instead of `className`.
- Returning two sibling elements without a wrapper or fragment.
- Lowercase component names.
- Writing `onClick={save()}`, which calls `save` during render. Pass `onClick={save}`.
- Defining components inside other components.
- Putting an object directly in braces: `{user}` throws "Objects are not valid as a React child".

## Interview questions

**1. What is a React component?**
A JavaScript function that returns JSX describing part of the UI; its name starts with a capital letter.

**2. Why must JSX have a single root element?**
A component returns one value, and JSX compiles to one function call. Fragments group siblings without adding a DOM node.

**3. What can go inside curly braces in JSX?**
Any JavaScript expression, but not statements like if or for.

**4. What does it mean for a component to be pure?**
It returns the same output for the same inputs and doesn't modify external things during rendering.

**5. What is a fragment?**
A wrapper (`<>...</>`) that groups elements without creating an extra DOM element.

## Key points

- Components are capitalised functions returning JSX.
- One root, closed tags, camelCase attributes.
- `{}` takes expressions.
- Keep rendering pure and define components at the top level.
