# Lists, keys and conditional rendering

Most screens are lists with conditions: show these items, hide that badge, say something when there is nothing.

## Mental model

A **key** is a **name tag**. When a list changes, React matches old and new items by name tag. With good tags it moves the right person to the right seat; with seat numbers as tags (array index), everyone gets mistaken for whoever sat there before.

## map to JSX

```jsx
<ul>
  {todos.map((todo) => (
    <li key={todo.id}>{todo.text}</li>
  ))}
</ul>
```

Keys must be **unique among siblings** and **stable** across renders. Use an id from your data.

## Why not the index?

If items are inserted, removed or reordered, index keys point to different items, so React reuses the wrong DOM and state (typed text jumps to another row). `Math.random()` is worse: every render creates new keys and remounts everything.

## Conditions

```jsx
{isLoggedIn ? <Dashboard /> : <LoginForm />}
{unread > 0 && <span>{unread} new</span>}

if (loading) return <p>Loading...</p>;
```

**Trap:** `{count && <Badge />}` renders `0` when count is 0. Write `count > 0 &&`.

## Filtering then rendering

```jsx
const visible = todos.filter((t) => showDone || !t.done);
if (visible.length === 0) return <p>Nothing to do.</p>;
```

## Resetting state with keys

Changing a component's `key` tells React it is a new component: `<ProfileForm key={userId} />` resets the form when the user changes.

## Common mistakes

- Missing keys (React warns in the console).
- Using the index as key for lists that reorder or delete.
- Putting the key on an inner element instead of the outermost one returned by map.
- `{items.length && ...}` rendering a stray 0.
- Forgetting `return` in a map callback with braces.

## Interview questions

**1. Why do lists need keys?**
So React can identify which items changed, moved or were removed between renders and keep their DOM and state correct.

**2. When is using the index as a key acceptable?**
For static lists that never reorder, insert or delete.

**3. What happens if two siblings share a key?**
React warns and may duplicate or drop elements.

**4. How do you render nothing?**
Return null, or use a condition that evaluates to false.

**5. How can you reset a component's state from outside?**
Give it a different key.

## Key points

- `map` with a stable `key`.
- `&&`, ternary or early return for conditions.
- Compare numbers explicitly before `&&`.
- Always design the empty state.
