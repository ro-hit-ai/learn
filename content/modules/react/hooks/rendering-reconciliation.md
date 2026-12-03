# Rendering, virtual DOM and reconciliation

Understanding what happens after `setState` explains most performance questions and many bugs.

## Mental model

React is an **architect with two blueprints**. When something changes, it draws a new blueprint (render), compares it with the old one (reconciliation) and sends builders to change **only the walls that differ** (commit). Drawing blueprints is cheap; moving walls is the expensive part.

## Three steps

1. **Trigger:** the first render, or a state update.
2. **Render:** React calls your components to get element objects.
3. **Commit:** React applies the minimal DOM changes, then runs effects.

## Virtual DOM

The tree of element objects is often called the virtual DOM. Comparing two of them is called **reconciliation**.

## Diffing rules

- Different element **type** at a position: the old subtree is destroyed (state lost) and a new one built.
- Same type: the DOM node is kept and changed props are applied.
- Lists are matched by **key**.

## What causes a re-render?

A component re-renders when its own state changes, when its parent re-renders, or when a context it reads changes. Props changing is a consequence of the parent rendering. `React.memo` can skip it.

## Batching

Several state updates in the same event are grouped into **one** render.

## State belongs to a position

React keeps state by the component's place in the tree. Same component in the same place keeps state; change the type or key and it resets.

## Common mistakes

- Thinking every re-render rewrites the whole DOM.
- Expecting state to be updated immediately after calling the setter.
- Defining components inside components, which remounts them each time.
- Using random keys.
- Optimising re-renders that cost nothing noticeable.

## Interview questions

**1. What is the virtual DOM?**
An in-memory tree of element objects describing the UI that React compares between renders.

**2. What is reconciliation?**
The process of comparing the new tree with the previous one to decide what to change.

**3. What triggers a re-render?**
State changes, parent re-renders, and consumed context changes.

**4. What is batching?**
Grouping multiple state updates into a single render.

**5. When is a component's state lost?**
When it is removed, or a different type or key appears at its position.

## Key points

- Trigger, render, commit.
- Type and key decide what is reused.
- Updates are batched.
- A render is not necessarily a DOM change.
