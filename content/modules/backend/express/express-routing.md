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


## Mental model

An Express app is a **switchboard**. Each incoming call states a method and a path; the switchboard connects it to the first matching handler.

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

## Form posts: express.urlencoded

`express.json()` only reads JSON bodies. A plain HTML `<form method="POST">` sends its fields as `name=Ada&text=hello`, with the header `Content-Type: application/x-www-form-urlencoded`. To read those you add a second parser:

```js
app.use(express.json());                          // reads Content-Type: application/json
app.use(express.urlencoded({ extended: false })); // reads Content-Type: application/x-www-form-urlencoded

app.get('/feedback', (req, res) => {
  res.send(`<form method="POST" action="/feedback">
  <input name="name" placeholder="Your name">
  <input name="text" placeholder="Message">
  <button>Send</button>
</form>`);
});

app.post('/feedback', (req, res) => {
  if (!req.body.text) return res.status(400).json({ error: 'text is required' });
  res.status(201).json({ from: req.body.name, text: req.body.text });
});
```

Open `http://localhost:3000/feedback` and send the form, or use curl: `-d` sends form data by default.

```bash
curl -i -X POST http://localhost:3000/feedback -d "name=Ada&text=hello"
# HTTP/1.1 201 Created
# {"from":"Ada","text":"hello"}
```

In CMD the command is the same. In PowerShell type `curl.exe` instead of `curl`:

```powershell
curl.exe -i -X POST http://localhost:3000/feedback -d "name=Ada&text=hello"
```

- Each parser only reads its own content type. With only `express.json()`, a form post leaves `req.body` undefined (Express 5), so `req.body.text` throws and you get a 500.
- `extended: false` keeps field names flat: `user[name]=Ada` becomes `{ "user[name]": "Ada" }`. `extended: true` builds nested objects: `{ user: { name: "Ada" } }`. Flat is enough for simple forms.
- A React app normally sends JSON with `fetch`, so you need `urlencoded` mainly for plain HTML forms and for services that post form data to your server.

## Status codes you will use most

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created (after POST) |
| 204 | No content (after DELETE) |
| 400 | Bad request (invalid input) |
| 404 | Not found |
| 500 | Server error |

## Common mistakes

- Forgetting `express.json()` and finding `req.body` undefined.
- Comparing a string param with a number.
- Sending two responses for one request.
- Returning 200 for errors.
- Forgetting `return` after sending an early error response.

## Interview questions

**1. What is a route?**
A combination of HTTP method and path pattern with a handler.

**2. Difference between params, query and body?**
Path segments, the string after ?, and the data sent in the request payload.

**3. What type is req.params.id?**
Always a string.

**4. What does express.json() do?**
Parses JSON request bodies into req.body.

**5. Which status after a successful delete with no content?**
204.

## Key points

- Routes pair a method and path with a handler.
- Read input from params, query and body.
- Answer with the right status code.
