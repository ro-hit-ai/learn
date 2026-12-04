# Frontend design: autocomplete

## 5-minute revision card

**Key rules**

- Debounce typing.
- Only the latest query may update the list.
- Cache recent results.
- Full keyboard support.
- Handle empty, loading and error.

**3 gotchas**

- A slow old response overwriting a newer one.
- Searching during IME composition.
- A list that closes before the click registers.

**3 interview one-liners**

- *Stale guard?* Compare the response's query or sequence with the latest.
- *Why abort?* Save bandwidth and avoid late handling.
- *ARIA role?* Combobox with a listbox popup.

---

**Track:** Senior · **Level:** CORE. The server side is covered in System Design.

## Mental model

A **waiter who only brings the latest order**: if you changed your mind, the earlier dish is not put on the table even if it comes out of the kitchen first or last.

## Architecture

```text
Input -> useAutocomplete (debounce, abort, cache) -> API
              |
           Listbox (options, highlight, keyboard)
```

## The race

```text
type "re"  -> request A ------------------> returns late
type "rea" -> request B ----> returns first
without a guard: A overwrites B
```

```javascript
function latest(search, show) {
  let seq = 0;
  return async (q) => { const mine = ++seq; const r = await search(q); if (mine === seq) show(r); };
}
const shown = [];
const slow = (q) => new Promise((res) => setTimeout(res, q === 'a' ? 20 : 1, q));
const run = latest(slow, (r) => shown.push(r));
await Promise.all([run('a'), run('ab')]);
console.log(shown.join());   // -> ab
```

## Keyboard

| Key | Action |
|---|---|
| Down / Up | move the highlight |
| Enter | choose |
| Escape | close, then clear |
| Tab | leave without trapping focus |

Focus stays in the input; `aria-activedescendant` points at the highlighted option, and the result count is announced politely.

## Component API

`<Autocomplete fetchOptions renderOption onSelect minChars debounceMs />`

## Common mistakes

- - A request per keystroke.
- - No guard against old responses.
- - Mouse-only selection.
- - Unbounded cache.
- - Highlighting by injecting HTML from user text.

## Interview questions

**1. How prevent out-of-order results?**
Track a sequence or abort the previous request, and apply only the latest.

**2. How cache?**
By normalised query with size and time limits, serving cached results instantly.

**3. What makes it accessible?**
The combobox pattern: correct roles and states, keyboard handling and announcements.

**4. What is a good debounce?**
Roughly 150 to 300 ms, tuned by measurement.

**5. How make it reusable?**
Separate logic in a hook from rendering, and accept a fetch function and render props.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const options = ['a', 'b', 'c'];
const move = (i, step) => (i + step + options.length) % options.length;
console.log(move(0, -1), move(2, 1));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 0
```

Adding the length before the remainder makes upward movement wrap correctly.
