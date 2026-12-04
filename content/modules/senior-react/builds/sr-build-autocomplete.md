# Build: autocomplete

## 5-minute revision card

**Key rules**

- Wait for a pause before requesting.
- Never let an old response overwrite a newer one.
- Keep focus in the input; move a highlight.
- Every state is visible: loading, empty, error.
- Selection closes the list.

**3 gotchas**

- Responses can arrive out of order.
- Blur fires before a click on an option.
- A selected value must not trigger a new search.

**3 interview one-liners**

- *Stale response fix?* A cleanup flag or AbortController.
- *Which attribute tracks highlight?* aria-activedescendant.
- *Why debounce?* Fewer requests while typing.

---

**Track:** Senior · **Level:** BUILD. Plan 25 minutes before coding, then build against the tests.

## Mental model

A **shop assistant who waits for you to finish the sentence**, and ignores their own answer to a question you have already changed.

## Plan

```text
query -> debounce 200ms -> search(query) -> results
state: query, open, results, status, highlighted index
keys:  ArrowDown / ArrowUp move, Enter select, Escape close
```

## Effect shape

```text
effect on query:
  timer = setTimeout(request, 200)
  cleanup: clear timer, mark this run as stale
```

## Wrapping the highlight

```js
const move = (i, d, n) => (i + d + n) % n;
console.log(move(0, -1, 3), move(2, 1, 3), move(-1, 1, 3));   // -> 2 0 0
```

## Common mistakes

- - Requesting for an empty query.
- - Highlight left over from old results.
- - Mouse works but keys do not.
- - No "no results" message.
- - Options without roles.

## Interview questions

**1. How do you handle race conditions here?**
Mark or abort the previous request in the effect cleanup so only the latest applies.

**2. Debounce or throttle?**
Debounce, because we want the value after typing pauses.

**3. How would you cache?**
Keep a map from query to results, with expiry, or use a query library.

**4. What are the accessibility parts?**
Combobox role, expanded state, a listbox with options and an active descendant.

**5. How scale to huge result sets?**
Limit on the server and virtualise if needed.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let latest = 0;
const shown = [];
function search(q, ms) { const id = ++latest; return new Promise((r) => setTimeout(r, ms)).then(() => { if (id === latest) shown.push(q); }); }
Promise.all([search('a', 30), search('ab', 5)]).then(() => console.log(shown.join()));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
ab
```

The older request finishes later but its id is no longer the latest, so it is ignored.
