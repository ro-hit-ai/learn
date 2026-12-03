# Pagination, search and sorting

Lists grow. Send one page at a time and let users narrow it down.

## Mental model

You don't carry the **whole library** to the reader. You bring one **shelf** at a time and let them say which subject they want.

## Server

```js
const page = Math.max(1, Number(req.query.page) || 1);
const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
const filter = { userId: req.userId };
if (req.query.search) filter.title = { $regex: escapeRegex(String(req.query.search)), $options: 'i' };

const [items, total] = await Promise.all([
  Product.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
  Product.countDocuments(filter),
]);
res.json({ items, page, pages: Math.ceil(total / limit), total });
```

```js
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
```

## Cursor pagination

For large or fast-changing lists, ask for items `createdAt < lastSeen`. It stays fast and doesn't skip or repeat rows.

## Client

Put `page` and `search` in the URL so refresh and sharing work. Reset to page 1 when the search changes. Debounce typing and cancel stale requests.

## Common mistakes

- Loading everything and filtering in the browser.
- No upper bound on `limit`.
- Unescaped user input in a regular expression.
- Staying on page 5 after a new search with one page.
- A request on every keystroke.

## Interview questions

**1. Offset vs cursor pagination?**
Offset skips a number of rows and is simple; cursor continues from the last item and is faster and stable at scale.

**2. Why cap the page size?**
To stop clients requesting huge amounts of data.

**3. Why escape search input used in a regex?**
Special characters can change the query or cause very slow matching.

**4. Why store filters in the URL?**
So views can be refreshed, bookmarked and shared.

**5. What is debouncing?**
Waiting for a pause in input before acting.

## Key points

- Paginate on the server.
- Clamp values.
- Escape search.
- URL is the state.
