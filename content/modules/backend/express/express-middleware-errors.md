# Express middleware and error handling

Everything in Express is **middleware**: functions that see the request in order and either respond or pass it on.

## Mental model

A request travels an **airport**: check-in, security, passport, gate. Each checkpoint may wave you through (`next()`), stop you (send a response) or call the supervisor (`next(err)`), who deals with all problems in one office.

## Chain

```js
app.use(express.json());
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});
```

Order matters: middleware only affects what is registered after it.

## Routers

```js
const notes = express.Router();
notes.get('/', list);
notes.post('/', create);
app.use('/api/notes', notes);
```

## Errors

```js
class AppError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

app.get('/notes/:id', async (req, res) => {
  const note = await find(req.params.id);
  if (!note) throw new AppError(404, 'Note not found');   // Express 5 catches async errors
  res.json(note);
});

app.use((req, res) => res.status(404).json({ error: { message: 'No such route' } }));

app.use((err, req, res, next) => {          // four arguments = error handler
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: { message: status === 500 ? 'Something went wrong' : err.message } });
});
```

In Express 4 you must `try/catch` and call `next(err)` in async handlers.

## Consistency

Return one error shape everywhere and never send stack traces to clients.

This app's `server/src/middleware` and `app.js` show the pattern.

## Common mistakes

- Forgetting `next()`, leaving requests hanging.
- Writing the error handler with three arguments.
- Registering routes after the 404 handler.
- Calling `res.json` and then `next()`.
- Leaking internal error messages.

## Interview questions

**1. What is middleware?**
A function with access to req, res and next that runs in sequence during a request.

**2. How does Express recognise error middleware?**
It has four parameters.

**3. What does next(err) do?**
Skips to the error-handling middleware.

**4. Why centralise error handling?**
Consistent responses, one place for logging, less repetition.

**5. How do async errors differ in Express 4 and 5?**
Express 5 forwards rejected promises automatically; Express 4 needs try/catch with next.

## Key points

- Order is everything.
- Routers organise routes.
- One error handler, one error shape.
- Hide internals on 500s.
