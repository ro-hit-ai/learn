# Brief: auth and task manager

## 5-minute revision card

**Key rules**

- Write the contract before the code.
- Every record belongs to a user.
- Validate at the boundary.
- One error shape everywhere.
- A milestone is done when its acceptance tests pass.

**3 gotchas**

- Starting with the UI before the API contract exists.
- Trusting a user id sent by the client.
- Skipping `.env.example` and `.gitignore`.

**3 interview one-liners**

- *Why acceptance tests first?* They define done without dictating the code.
- *401 vs 404 for others' data?* 401 when not logged in; 404 so you do not reveal the record exists.
- *Why separate app from server?* So tests can create the app without listening.

---

**Track:** Senior · **Level:** CORE. **You type all of the code.** This brief and the milestone tests are all you get; there is no solution to copy.

## Mental model

A brief is a **building contract**: rooms (features), plumbing (data), doors (API) and an inspector (tests). How you lay the bricks is your craft.

## Requirements

- Register, log in, log out; sessions in an httpOnly cookie.
- Create, list, edit, complete and delete **your own** tasks.
- Filter by status and paginate. A small React client.
- Non-functional: validated input, no leaked errors, tests.

## Data model

```text
User { name, email (unique), passwordHash }
Task { userId -> User (indexed), title (1..120), status: open|done, timestamps }
```

## API contract

```text
GET  /api/health              200 {status:'ok', db:'up'}
POST /api/auth/register       201 {user} + cookie | 400 | 409
POST /api/auth/login          200 {user} + cookie | 401
POST /api/auth/logout         204
GET  /api/auth/me             200 {user} | 401
GET  /api/tasks?status&page&limit   {items,total,page,pages}
POST /api/tasks               201 {task:{id,title,status}}
PATCH /api/tasks/:id          200 {task} | 404
DELETE /api/tasks/:id         204 | 404
errors: {error:{code,message}}
```

## Folder structure

```text
tasks/
  server/ src/{app.js,index.js,config.js,models/,routes/,controllers/,middleware/}
          acceptance/  .env.example
  client/ src/{App.jsx,api.js,components/}  acceptance/
```

## Milestones

| # | Build | Done when |
|---|---|---|
| 1 | skeleton, database, errors | `m1.test.mjs` passes |
| 2 | authentication | `m2.test.mjs` passes |
| 3 | tasks API | `m3.test.mjs` passes |
| 4 | React client | `m4.test.jsx` passes |

## Do this yourself first

Before milestone 1: sketch the data model from memory, list every status code, and write one sentence on how a request proves who it is.

## Common errors

| Symptom | Likely cause |
|---|---|
| `req.body` undefined | `express.json()` missing or registered late |
| cookie never sent back | wrong flags or no `cookie-parser` |
| `Cast to ObjectId failed` 500 | id not validated |
| tests hang | database not connected before listening |
| port in use | an old process still running |

## Common mistakes

- - Building features outside the contract.
- - One giant server file.
- - No `.env.example`.
- - Different error shapes per route.
- - Postponing validation.

## Interview questions

**1. How do you turn a vague requirement into an API?**
Identify resources and actions, define data and ownership, write request and response shapes with status codes, and confirm edge cases before coding.

**2. Why define errors up front?**
Clients can handle them consistently and tests can assert them.

**3. How do you keep a project testable?**
Export the app separately from startup, inject configuration, and keep logic out of route files.

**4. What belongs in the first commit?**
Skeleton, ignore file, example environment file, README and a health check.

**5. How do you scope an MVP?**
The smallest end-to-end slice that proves the core value, with the rest listed as later.
