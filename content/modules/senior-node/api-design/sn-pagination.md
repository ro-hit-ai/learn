# Pagination strategies

## 5-minute revision card

**Key rules**

- Always sort, with a unique tie-breaker.
- Cap the page size.
- Cursor pagination for large or changing data.
- Treat cursors as opaque and validate them.
- Index the sort order.

**3 gotchas**

- Large offsets still read the skipped rows.
- New items shift offset pages, causing repeats.
- A cursor on a non-unique field skips ties.

**3 interview one-liners**

- *Keyset?* Continue after the last seen sort values.
- *Total counts?* Often expensive; consider omitting or estimating.
- *Next page detection?* Fetch one more than the limit.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Offset is **"skip 500 pages"** by counting each; a cursor is a **bookmark** you open directly.

## Compare

```text
offset:  jump to any page, slow when deep, unstable under inserts
cursor:  fast with an index, stable, next/previous only
```

## Drift

```js
const list = [5, 4, 3, 2, 1];
const page1 = list.slice(0, 2);
list.unshift(6);
console.log(page1.join(), list.slice(2, 4).join());   // -> 5,4 4,3
```

Item 4 appears twice.

## Compound condition

```text
sort by createdAt desc, id desc
next page:  createdAt < c  OR  (createdAt = c AND id < i)
```

## Opaque cursor

```js
const c = Buffer.from(JSON.stringify([10, 3])).toString('base64url');
console.log(c, Buffer.from(c, 'base64url').toString());   // -> WzEwLDNd [10,3]
```

Base64 hides nothing; sign it if tampering matters.

## Common mistakes

- - No ORDER BY.
- - Unlimited limit parameter.
- - Cursor without tie-breaker.
- - Counting millions of rows per request.
- - Trusting cursor contents.

## Interview questions

**1. Why is deep offset slow?**
The database walks and discards all skipped entries.

**2. How does cursor pagination work?**
Filter for rows after the last sort key using an index.

**3. When is offset fine?**
Small, stable data where jumping to a page matters.

**4. How handle equal timestamps?**
Add a unique field to the sort and the cursor.

**5. What should the response contain?**
Items and a next cursor, or null at the end.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const rows = [[3, 'c'], [2, 'b'], [2, 'a'], [1, 'z']];
const after = ([t]) => rows.filter((r) => r[0] < t).map((r) => r[1]).join();
console.log(after(rows[1]));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
z
```

Filtering only on time loses `a`, which shares the timestamp. The tie-breaker is required.
