# Suspense for data

## 5-minute revision card

**Key rules**

- A boundary shows a fallback while something inside is not ready.
- Only Suspense-aware sources suspend: lazy, use with a cached promise, frameworks and libraries.
- Fetching in an effect does not suspend.
- Create promises outside render or cache them.
- Transitions keep old content instead of flashing a fallback.

**3 gotchas**

- Creating a new promise on every render, which suspends for ever.
- One boundary around the whole page.
- No error boundary for rejected promises.

**3 interview one-liners**

- *Suspense is?* A way to declare what to show while a subtree waits.
- *use(promise)?* Reads a promise's value, suspending until it settles.
- *Waterfall?* Requests that start only after earlier ones finish.

---

**Track:** Senior · **Level:** CORE. `use` is a React 19 API; the playground runs React 19.

## Mental model

A **theatre curtain** over part of the stage. While that scene is not ready the curtain stays down there; the rest of the play continues.

## Boundaries

```text
<Page>
  <Header/>                       visible at once
  <Suspense fallback="profile…">  <Profile/>   </Suspense>
  <Suspense fallback="posts…">    <Posts/>     </Suspense>
</Page>
```

## Reading data

```jsx
import { Suspense, use } from 'react';
const cache = new Map();
function getUser(id) {
  if (!cache.has(id)) cache.set(id, Promise.resolve({ id, name: 'Asha' }));
  return cache.get(id);
}
function Profile({ id }) {
  const user = use(getUser(id));
  return <h2>{user.name}</h2>;
}
export default function Page() {
  return <Suspense fallback={<p>Loading…</p>}><Profile id={1} /></Suspense>;
}
```

## Avoiding waterfalls

```js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function parallel() {
  const start = Date.now();
  await Promise.all([wait(40), wait(40)]);
  return Date.now() - start < 75;
}
console.log(await parallel());   // -> true
```

Start requests before rendering the components that read them.

## Common mistakes

- - Expecting Suspense to notice an effect fetch.
- - Uncached promises.
- - Fallbacks that jump the layout.
- - Boundaries placed without thinking about what should appear together.
- - Forgetting retry after errors.

## Interview questions

**1. What does Suspense do?**
It shows a fallback while descendants are waiting for code or data from a Suspense-enabled source.

**2. Why must the promise be cached?**
Each render would otherwise create a new pending promise and never finish.

**3. How are errors handled?**
A rejected promise throws to the nearest error boundary.

**4. How avoid a fallback flash on navigation?**
Perform the update in a transition so React keeps showing the current content.

**5. How do you prevent waterfalls?**
Initiate fetches early and in parallel, often at the route level.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const cache = new Map();
const load = (id) => { if (!cache.has(id)) cache.set(id, Promise.resolve(id)); return cache.get(id); };
console.log(load(1) === load(1), Promise.resolve(1) === Promise.resolve(1));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false
```

The cache returns the same promise object each time; calling `Promise.resolve` again creates a different one, which Suspense would treat as new work.
