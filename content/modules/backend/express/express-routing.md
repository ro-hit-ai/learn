# Express routing

Express is a small framework on top of Node's `http` module. You describe **routes**: a method plus a
path, and a function that handles the request.

```js
import express from 'express';

const app = express();
app.use(express.json()); // parse JSON request bodies into req.body

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
```

## The request and the response

- `req.params`: values from the path, e.g. `/notes/:id` -> `req.params.id`
- `req.query`: the query string, e.g. `/notes?search=react` -> `req.query.search`
- `req.body`: the parsed JSON body (needs `express.json()`)
- `res.json(data)`: send JSON. `res.status(201).json(data)`: set the status code first.

## A small CRUD API in memory

```js
let notes = [{ id: 1, text: 'Learn Express' }];
let nextId = 2;

app.get('/notes', (req, res) => res.json(notes));

app.get('/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: 'Note not found' });
  res.json(note);
});

app.post('/notes', (req, res) => {
  if (!req.body.text) return res.status(400).json({ error: 'text is required' });
  const note = { id: nextId++, text: req.body.text };
  notes.push(note);
  res.status(201).json(note);
});

app.delete('/notes/:id', (req, res) => {
  notes = notes.filter((n) => n.id !== Number(req.params.id));
  res.status(204).end();
});
```

Note: `req.params.id` is always a **string**. Convert it with `Number()` before comparing.

## Middleware

A middleware is a function `(req, res, next)` that runs before your route. Call `next()` to continue.

```js
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});
```

`express.json()` is itself a middleware. Order matters: middleware only runs for routes registered **after** it.

## Status codes you will use most

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created (after POST) |
| 204 | No content (after DELETE) |
| 400 | Bad request (invalid input) |
| 404 | Not found |
| 500 | Server error |
