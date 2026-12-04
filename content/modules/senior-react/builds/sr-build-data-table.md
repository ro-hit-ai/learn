# Build: data table with sorting and filtering

## 5-minute revision card

**Key rules**

- Store the controls, derive the rows.
- Never sort the source array in place.
- Compare numbers as numbers.
- Filter, then sort, then paginate.
- Reset the page when the filter changes.

**3 gotchas**

- The default sort compares as text.
- A page index can end up past the last page.
- Index keys scramble row state after sorting.

**3 interview one-liners**

- *Order of steps?* Filter, sort, paginate.
- *Announce sort?* aria-sort on the header cell.
- *Huge data?* Do it on the server.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

A **spreadsheet view** is a lens over the data: changing the lens never changes the rows underneath.

## Pipeline

```text
rows -> filter(query) -> sort(key, direction) -> slice(page)
```

## Sorting by type

```js
console.log([10, 9, 1].toSorted().join(), [10, 9, 1].toSorted((a, b) => a - b).join());   // -> 1,10,9 1,9,10
console.log(['b', 'a10', 'a9'].toSorted((a, b) => a.localeCompare(b, undefined, { numeric: true })).join());   // -> a9,a10,b
```

## Common mistakes

- - Storing filtered rows in state.
- - Mutating props.
- - Unsortable headers that look clickable.
- - Empty table without a message.
- - Pagination before filtering.

## Interview questions

**1. Where should sorting happen?**
On the client for small sets, on the server when data is paginated or large.

**2. How keep it fast?**
Derive with memoisation if measured slow and virtualise long pages.

**3. Why stable keys?**
So row state follows the record through reordering.

**4. How make sorting accessible?**
Buttons in headers and aria-sort on the active column.

**5. How share a view?**
Encode filter, sort and page in the URL.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const rows = [3, 1, 2];
const sorted = rows.sort((a, b) => a - b);
console.log(rows.join(''), rows === sorted);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
123 true
```

`sort` changes the original and returns it. Use `toSorted` or copy first.
