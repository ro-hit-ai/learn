# CORS and protecting routes

Your React app and API often live on different origins. The browser blocks reading responses unless the server allows it.

## Mental model

The same-origin policy is a **building rule**: visitors from other buildings may not read your mail. CORS is the **guest list** your server gives the browser's doorman. It controls browsers only; it is not a lock on the door.

## Origin

Scheme + host + port. `http://localhost:5173` and `http://localhost:3000` are different origins.

## Configuring

```js
app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
```

```js
fetch(url, { credentials: 'include' });
```

With credentials the origin must be explicit, not `*`.

## Preflight

For some requests (such as JSON `PATCH`) the browser first sends `OPTIONS` to ask permission.

## A dev proxy

Vite can forward `/api` to your server, making everything same-origin during development (this app does that).

## Authentication vs authorisation

Authentication: **who are you?** Authorisation: **may you do this?**

```js
const note = await Note.findOne({ _id: req.params.id, userId: req.userId });
if (!note) return res.status(404).json({ error: 'Not found' });
```

Checking only that someone is logged in lets users read others' data (insecure direct object reference).

## Roles

```js
const requireRole = (role) => (req, res, next) => (req.user.role === role ? next() : res.status(403).end());
```

## Common mistakes

- `origin: '*'` with credentials.
- Believing CORS protects against curl or scripts.
- Forgetting `credentials: 'include'`.
- Not checking ownership.
- Taking the user id from the request body.

## Interview questions

**1. What is CORS?**
A mechanism where servers tell browsers which other origins may read their responses.

**2. What is a preflight request?**
An OPTIONS request the browser sends to check permission before certain requests.

**3. Authentication vs authorisation?**
Identity versus permission.

**4. Does CORS secure an API?**
No; non-browser clients ignore it.

**5. What is IDOR?**
Accessing another user's object by changing an id because ownership isn't checked.

## Key points

- Allow specific origins.
- Credentials need both sides.
- Check ownership on every query.
- CORS is not authentication.
