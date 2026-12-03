# Milestone 4: React client

## 5-minute revision card

**Key rules**

- Ask `/me` before deciding what to show.
- One API module.
- Every input has a label.
- Show errors with `role="alert"`.
- The server's response is the truth.

**3 gotchas**

- Flashing the login form while still checking.
- Updating state by mutating the array.
- Labels that do not wrap or reference their input.

**3 interview one-liners**

- *How do tests find your inputs?* By role and accessible name.
- *Why a dev proxy?* Same origin, so cookies just work.
- *Loading vs guest?* Different states; never merge them.

---

**Track:** Senior · **Level:** CORE. The tests use only what a user can perceive, so your component structure is free.

## Mental model

The client is a **window onto the API**: it shows what the server says, asks for changes, and says plainly when something failed.

## Required names

| Element | Accessible name |
|---|---|
| inputs | "Email", "Password", "New task" |
| buttons | "Log in", "Add" |
| each task | a checkbox named with the task title |
| errors | `role="alert"` |

## Checkpoints

1. API module with errors.
2. Auth gate: loading, guest, signed in.
3. List, add, complete.
4. Errors visible.

## Immutable update

```js
const tasks = [{ id: 1, done: false }];
const next = tasks.map((t) => (t.id === 1 ? { ...t, done: true } : t));
console.log(tasks[0].done, next[0].done);   // -> false true
```

## Common mistakes

- - Placeholders instead of labels.
- - Ignoring `res.ok`.
- - Optimistic updates with no rollback.
- - Fetching in render.
- - Index keys.

## Interview questions

**1. How do you handle auth state on first load?**
A loading state while asking the server, then guest or signed in.

**2. How do you test a component that fetches?**
Replace the network with a fake following the contract and assert on what the user sees.

**3. Where should server data live?**
In a query cache or a small data layer, not duplicated across components.

**4. How do you avoid double submits?**
Disable the control while the request is pending.

**5. What makes a component test robust?**
Querying by role and name rather than structure or class.
