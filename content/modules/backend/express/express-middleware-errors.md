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

## A ready-made logger: morgan

Writing the logger yourself teaches you how middleware works. In projects most people use **morgan**, which does the same job and also prints the status and the time taken (it waits for the response to finish, like the `res.on('finish')` logger in the lab):

```js
import morgan from 'morgan';

app.use(morgan('dev'));   // register it first so it sees every request
```

```text
GET /api/notes 200 0.631 ms - 25
GET /nope 404 1.330 ms - 143
```

The columns are method, URL, status, time and response size in bytes. `'dev'` is short and coloured for your terminal; `'combined'` is the standard server log format. You can also choose the fields: `morgan(':method :url :status :response-time ms')`. For structured JSON logs in production, the senior track shows pino.

## Routers

```js
const notes = express.Router();
notes.get('/', list);
notes.post('/', create);
app.use('/api/notes', notes);
```

## App, router and route level

Where you register a middleware decides which requests it sees.

| Level | How | Runs for |
|---|---|---|
| App | `app.use(fn)` | every request |
| Router | `router.use(fn)` | only requests that reach that router |
| Route | `router.delete('/:id', fn, handler)` | only that method and path |

```js
app.use(express.json());                        // app level: every request

const notes = express.Router();
notes.use((req, res, next) => {                 // router level: only /api/notes/...
  res.set('X-Notes-Api', '1');
  next();
});

function requireConfirm(req, res, next) {       // route level: only where you list it
  if (req.get('X-Confirm') !== 'yes') {
    return res.status(400).json({ error: { message: 'Send X-Confirm: yes to delete' } });
  }
  next();
}

notes.get('/', list);
notes.delete('/:id', requireConfirm, remove);   // runs requireConfirm, then remove
app.use('/api/notes', notes);
```

`GET /health` never gets the `X-Notes-Api` header. `DELETE /api/notes/1` answers 400 without `X-Confirm: yes` and 204 with it. Use the narrowest level that does the job: a login check on a whole router, a confirmation or ownership check on single routes.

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

### Async errors: Express 4 and Express 5

Express 5 looks at the promise an `async` handler returns and, if it rejects, calls `next(err)` for you. **Express 4 does not.** The `throw` above, in Express 4, never reaches your error handler: the rejection is unhandled, and since Node 15 an unhandled rejection **stops the whole server**. (Tested: the client's connection is reset and the process exits with code 1.)

In Express 4 you pass the error on yourself:

```js
app.get('/notes/:id', async (req, res, next) => {
  try {
    const note = await find(req.params.id);
    if (!note) throw new AppError(404, 'Note not found');
    res.json(note);
  } catch (err) {
    next(err);   // hand it to the error handler
  }
});
```

Writing `try/catch` in every route gets tiring, so Express 4 projects usually wrap handlers once:

```js
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/notes/:id', asyncHandler(async (req, res) => {
  const note = await find(req.params.id);
  if (!note) throw new AppError(404, 'Note not found');   // reaches the error handler again
  res.json(note);
}));
```

In **both** versions, an error thrown inside a callback (for example in `setTimeout` or an old callback-style library) is outside the promise, so there you still call `next(err)` yourself. Check your version with `npm ls express`: many tutorials and company codebases still use Express 4.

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
