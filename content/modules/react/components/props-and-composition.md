# Props and composition

**Props** are the inputs of a component. They let one component display many different things.

## Mental model

A component is a **function**, and props are its **arguments**. Data flows **one way, downward**, like water: parents pour values into children. A child may read them but never rewrite them. `children` is an **empty slot** in a picture frame: whatever you put between the tags goes in the slot.

## Passing and reading props

```jsx
function ProductCard({ name, price, inStock = true }) {
  return (
    <article>
      <h3>{name}</h3>
      <p>Rs {price}</p>
      {!inStock && <p>Sold out</p>}
    </article>
  );
}

<ProductCard name="Chai" price={40} />
<ProductCard name="Samosa" price={20} inStock={false} />
```

Strings can use quotes; everything else needs braces.

## children

```jsx
function Panel({ title, children }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

<Panel title="Menu">
  <ProductCard name="Chai" price={40} />
</Panel>
```

## Props are read-only

Never write `props.price = 10`. If something must change, the **owner** of the data changes it (with state) and passes down the new value.

## Callbacks are props too

```jsx
function DeleteButton({ onDelete }) {
  return <button onClick={onDelete}>Delete</button>;
}
```

The child reports an event upward by calling a function the parent gave it.

## Spreading props

`<ProductCard {...product} />` passes every property of `product`. Handy, but it can hide what a component receives, so use it sparingly.

## Composition

Instead of one component with twenty boolean props, make small pieces and combine them: `<Card><CardTitle/><CardBody/></Card>`.

## Common mistakes

- Passing numbers as strings: `price="40"` and then adding to it.
- Mutating props or objects received as props.
- Forgetting braces around the destructured parameter: `function C(name)` receives the whole props object.
- Forgetting to render `{children}` so nested content vanishes.
- Copying a prop into state and wondering why it stops updating.

## Interview questions

**1. What are props?**
Read-only inputs passed from a parent component to a child.

**2. What is the children prop?**
Whatever is written between a component's opening and closing tags.

**3. How does a child send information to its parent?**
By calling a function the parent passed down as a prop.

**4. What is prop drilling?**
Passing props through several layers of components that don't use them, just to reach a deep child.

**5. Composition or inheritance in React?**
Composition. Combine components and pass children or components as props.

## Key points

- Props go down, events go up through callbacks.
- Destructure props and give defaults.
- `children` makes wrapper components.
- Never mutate props.
