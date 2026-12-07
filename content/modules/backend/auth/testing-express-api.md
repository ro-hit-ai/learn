# Testing an API with Jest and supertest

API tests send real requests to your app and check status codes and bodies.

## Mental model

Tests are a **dress rehearsal** with a disposable set: real actors (your routes), a stage you can burn down afterwards (a temporary database).

## Split app and server

```js
// app.js
export function createApp() { const app = express(); /* routes */ return app; }
// index.js
await connectDb(); createApp().listen(PORT);
```

## A test

```js
import request from 'supertest';
const app = createApp();

test('creating a note requires login', async () => {
  const res = await request(app).post('/api/notes').send({ title: 'x' });
  expect(res.status).toBe(401);
});
```

## Database

```js
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterEach(() => Note.deleteMany({}));
afterAll(async () => { await mongoose.disconnect(); await mongod.stop(); });
```

Never test against your real data.

## Cookies

`const agent = request.agent(app)` keeps cookies between requests.

## Testing a middleware on its own

A middleware is just a function `(req, res, next)`. You can call it with fake objects: no server, no database, no supertest. That makes it a **unit test**, while the supertest tests above are integration tests.

```js
// middleware/requireAuth.test.js
import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { requireAuth } from './requireAuth.js';

process.env.JWT_SECRET = 'test-secret';

function fakeRes() {
  const res = {};
  res.status = jest.fn(() => res);   // returns res, so res.status(401).json(...) still chains
  res.json = jest.fn(() => res);
  return res;
}

test('no cookie: 401 and next is not called', () => {
  const req = { cookies: {} };
  const res = fakeRes();
  const next = jest.fn();

  requireAuth(req, res, next);

  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

test('valid token: sets req.userId and calls next()', () => {
  const token = jwt.sign({ sub: 'user-1' }, process.env.JWT_SECRET);
  const req = { cookies: { token } };
  const res = fakeRes();
  const next = jest.fn();

  requireAuth(req, res, next);

  expect(req.userId).toBe('user-1');
  expect(next).toHaveBeenCalledWith();   // called with no error
  expect(res.status).not.toHaveBeenCalled();
});
```

- `jest.fn()` records every call, so you can check what the middleware did with `res` and `next`.
- With ES modules (the `--experimental-vm-modules` test script from the lab), import `jest` from `@jest/globals`.
- Fake only what the middleware reads. If it later calls `req.get(...)`, add a `get` function to the fake request.
- Keep a few supertest tests too: a unit test can't catch a middleware registered in the wrong order.

## What to cover

Success, validation failure, not logged in, wrong user, not found.

This app's `server/tests` are a working example.

## Common mistakes

- Calling `listen` in tests and leaving handles open.
- Tests that depend on order.
- Running tests against the development database.
- Only testing the happy path.
- Forgetting `await`, so tests pass incorrectly.

## Interview questions

**1. What is supertest?**
A library that sends HTTP requests to an Express app in tests and asserts on responses.

**2. Unit vs integration test?**
A unit test checks one piece in isolation; an integration test checks pieces working together, such as route plus database.

**3. Why separate app from server?**
So tests can use the app without opening a port or connecting to the real database.

**4. How keep tests independent?**
Reset data between tests.

**5. Which cases should auth tests include?**
No token, bad token, correct user, other user.

## Key points

- Export the app.
- Temporary database.
- Reset between tests.
- Test failures too.
