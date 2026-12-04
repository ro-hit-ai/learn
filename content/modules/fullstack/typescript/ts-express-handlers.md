# TypeScript: typing Express handlers

## 5-minute revision card

**Key rules**

- RequestHandler takes params, response body, request body and query types.
- Query and body values come from outside, so check them.
- Import types with import type.
- Type the error shape once and reuse it.
- Run the type check in CI, because Node only strips types.

**3 gotchas**

- Typing req.body does not validate it.
- Params are always strings.
- Returning res.json from a handler is not needed.

**3 interview one-liners**

- *Typed handler?* RequestHandler with four type arguments.
- *Is req.body safe?* Only after a runtime check.
- *Node and TS?* Node removes types; tsc checks them.

---

**Track:** 30-day plan, optional TypeScript topic · about 110 minutes. Do the Express routing lesson and the types lesson first.

## Mental model

Types describe the **form you expect to receive**. Anyone can still post you a blank or forged form, so a clerk at the door must read it.

## The four slots

```text
 RequestHandler< Params , ResBody , ReqBody , Query >
                  /notes/:id  json out   json in   ?q=
```

## Typing a handler

```ts
import express, { type RequestHandler } from 'express';

type Note = { id: number; text: string };
type ApiError = { error: { code: string; message: string } };

const notes: Note[] = [{ id: 1, text: 'first' }];

const getNote: RequestHandler<{ id: string }, Note | ApiError> = (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No such note' } });
    return;
  }
  res.json(note);
};

export const app = express();
app.get('/notes/:id', getNote);
```

## The compiler catches wrong responses

```ts
import type { RequestHandler } from 'express';

export const bad: RequestHandler<{ id: string }, { id: number }> = (req, res) => {
  res.json({ id: req.params.id });          // error TS2322
};
```

## Body: type plus check

```ts
import express, { type RequestHandler } from 'express';

type NewNote = { text: string };

function isNewNote(value: unknown): value is NewNote {
  return typeof value === 'object' && value !== null && 'text' in value && typeof value.text === 'string';
}

const create: RequestHandler<{}, unknown, unknown> = (req, res) => {
  if (!isNewNote(req.body)) {
    res.status(400).json({ error: { code: 'VALIDATION', message: 'text is required' } });
    return;
  }
  res.status(201).json({ id: 2, text: req.body.text.trim() });
};

export const app = express();
app.use(express.json());
app.post('/notes', create);
```

Declaring the body as `unknown` forces the check. A schema library such as zod can both validate and produce the type.

## Query strings

```ts
import type { RequestHandler } from 'express';

export const list: RequestHandler<{}, { limit: number }, never, { limit?: string }> = (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  res.json({ limit });
};
```

A query value can also arrive as an array at runtime, so validate strictly for anything important.

## Error middleware

```ts
import type { ErrorRequestHandler } from 'express';

export const onError: ErrorRequestHandler = (err, req, res, next) => {
  const message = err instanceof Error ? err.message : 'Unknown error';
  res.status(500).json({ error: { code: 'SERVER', message } });
};
```

## Common mistakes

- - Declaring the body type and trusting it.
- - Treating params as numbers.
- - Importing types without `import type` when Node runs the file.
- - Forgetting `express.json()`.
- - Never running the type check.

## Interview questions

**1. How type an Express handler?**
Use RequestHandler with types for params, response body, request body and query.

**2. Does that validate input?**
No, types are erased, so validate at runtime.

**3. What is a type guard?**
A function whose return type tells the compiler the argument has a given type when it returns true.

**4. How share a type between validation and code?**
Infer it from a schema, as zod can.

**5. How does Node run TypeScript?**
Recent versions strip the types and run the JavaScript without checking.

## Predict the output

Write your answer down **before** scrolling to the end.

```ts
type Query = { limit?: string };
const read = (q: Query): number => Math.min(Number(q.limit) || 10, 50);
console.log(read({}));
console.log(read({ limit: '200' }));
console.log(read({ limit: 'abc' }));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
10
50
10
```

A missing or non-numeric value gives NaN, which falls back to 10, and large values are capped at 50.
