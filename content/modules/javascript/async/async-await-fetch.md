# async/await and fetch

`async`/`await` lets you write promise code that reads top to bottom like normal code. Combined with `fetch`,
it's how your React app will talk to your Express API.

## Mental model

`await` is a **bookmark**. When a function reaches `await somePromise`, it puts a bookmark at that line, **steps out**
so the rest of the program keeps running, and comes back to the bookmark when the promise settles.
An `async` function is simply a function that's allowed to use bookmarks, and it always hands back a promise of its result.
Nothing is paused except that one function.

## async functions

```js
async function getNumber() {
  return 42;
}
getNumber();                    // a Promise that resolves to 42
getNumber().then(console.log);  // 42
```

An `async` function **always returns a promise**. Returning a value fulfills it; throwing rejects it.

## await

```js
async function showUser() {
  const res = await fetch('https://api.github.com/users/octocat');
  const user = await res.json();
  console.log(user.name);
}
```

- `await` only works **inside an `async` function** (or at the top level of an ES module).
- It waits for the promise and gives you its value; if the promise rejects, `await` **throws**.

## Error handling with try/catch

```js
async function loadUser(name) {
  try {
    const res = await fetch(`https://api.github.com/users/${name}`);
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error('Could not load user:', err.message);
    return null;
  } finally {
    console.log('finished');   // hide the loading spinner here
  }
}
```

## fetch: the details that bite

```js
const res = await fetch('/api/notes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'hello' }),
});
```

1. `fetch` returns a **Response**, not the data. Read the body with `await res.json()` (or `res.text()`).
2. `fetch` **does not reject on HTTP errors** like 404 or 500; it only rejects on network failure.
   **Always check `res.ok`** (true for statuses 200-299).
3. To send JSON, set the `Content-Type` header and `JSON.stringify` the body.
4. To send cookies to another origin, add `credentials: 'include'` (this app's API client does).

## Loading and error states

Every real request has three states, and your UI should show each one:

```js
showSpinner();
try {
  const notes = await loadNotes();
  renderNotes(notes);
} catch {
  showError('Could not load notes');
} finally {
  hideSpinner();
}
```

## Sequential vs parallel

```js
const user = await getUser();               // these depend on each other: sequential is right
const orders = await getOrders(user.id);

const [a, b] = await Promise.all([getA(), getB()]);   // independent: run them in parallel
```

## await in loops

```js
for (const id of ids) {
  await save(id);                                 // one after another (on purpose)
}
await Promise.all(ids.map((id) => save(id)));     // all at once
```

`forEach` with an async callback does **not** wait: `ids.forEach(async (id) => await save(id))` finishes immediately.

## Common mistakes

- **Forgetting `await`:** `const data = res.json()` gives you a promise, not the data.
- **Not checking `res.ok`**, then trying to use an error page as data.
- **`await` inside `forEach`**, expecting it to wait.
- **No `try`/`catch`**, so a failed request becomes an unhandled rejection.
- **Making independent requests sequential** with back-to-back `await`s.
- **Using `await` in a non-async function:** a syntax error.

## Interview questions

**1. What does the `async` keyword do?**
It makes a function always return a promise and allows `await` inside it.

**2. What does `await` do?**
It suspends the async function until the promise settles, then returns the value or throws the rejection reason. Other code keeps running meanwhile.

**3. How do you handle errors with async/await?**
Wrap the awaits in `try`/`catch` (and `finally` for cleanup), or call `.catch()` on the promise the async function returns.

**4. Does `fetch` reject on a 404?**
No. It only rejects on network errors, so you must check `response.ok` or `response.status`.

**5. Why doesn't `await` work as expected inside `forEach`?**
`forEach` ignores the promises its callback returns, so it doesn't wait. Use `for...of` (sequential) or `Promise.all` with `map` (parallel).

## Key points

- `async` functions return promises; `await` pauses only that function.
- Use `try`/`catch`/`finally` for errors and cleanup.
- `fetch` returns a Response: check `res.ok`, then `await res.json()`.
- Send JSON with a `Content-Type` header and `JSON.stringify`.
- Sequential `await` for dependent steps, `Promise.all` for independent ones.
