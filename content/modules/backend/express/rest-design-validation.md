# REST design, status codes and validation

A well-designed API is predictable: someone can guess the next endpoint.

## Mental model

REST treats your data as **things in a filing cabinet**. The URL names the drawer or folder (a **noun**); the method is what you do with it (a **verb**); the status code is the clerk's reply.

## Resources

| Method and path | Meaning | Success |
|---|---|---|
| GET /notes | list | 200 |
| POST /notes | create | 201 |
| GET /notes/:id | read one | 200 |
| PATCH /notes/:id | change part | 200 |
| PUT /notes/:id | replace | 200 |
| DELETE /notes/:id | remove | 204 |

Use nouns, not `/getNotes`. Nest sparingly: `/users/:id/notes`.

## Properties of methods

GET is **safe** (changes nothing). PUT and DELETE are **idempotent** (repeating has the same effect). POST is neither.

## Errors

400 invalid input, 401 not logged in, 403 not allowed, 404 missing, 409 conflict, 422 unprocessable, 429 too many, 500 server fault.

## Validation with zod

```js
const noteSchema = z.object({ title: z.string().trim().min(1).max(100), body: z.string().max(5000).default('') });

const result = noteSchema.safeParse(req.body);
if (!result.success) return res.status(400).json({ error: result.error.issues });
```

Allow only the fields you expect, so nobody sets `isAdmin`.

## Query features

`/notes?page=2&limit=20&sort=-createdAt&search=react`.

## Document it

A README table with method, path, body, responses; or a Postman or Thunder Client collection committed with the code.

## Common mistakes

- Verbs in URLs.
- Returning 200 with `{ success: false }`.
- Passing `req.body` straight to the database.
- Confusing 401 and 403.
- Different error shapes on different routes.

## Interview questions

**1. What is REST?**
A style where resources are identified by URLs and manipulated with standard HTTP methods, statelessly.

**2. PUT vs PATCH?**
PUT replaces the whole resource; PATCH changes part of it.

**3. What is idempotency?**
Repeating a request has the same effect as making it once.

**4. 401 vs 403?**
401 means not authenticated; 403 means authenticated but not permitted.

**5. Why validate on the server?**
Input can't be trusted; validation protects data and gives clear errors.

## Key points

- Nouns and methods.
- Meaningful status codes.
- Whitelist and validate input.
- Document endpoints.
