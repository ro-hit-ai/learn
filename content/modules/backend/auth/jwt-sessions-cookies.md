# Sessions, JWT and cookies

HTTP forgets you after each request. Sessions or tokens remind the server who you are.

## Mental model

A **session** is a cloakroom ticket: you hold a number, the server keeps your things. A **JWT** is a **stamped wristband**: your details are on it and the stamp proves it's genuine, so the guard needn't look you up, but taking it back early is hard.

## Comparison

| | Session | JWT |
|---|---|---|
| Server stores | session data | nothing (just the secret) |
| Cookie holds | random id | signed claims |
| Revoke | delete the session | wait for expiry or keep a blocklist |

## JWT

Three parts: header, payload, signature. The payload is **readable** by anyone; it is signed, not encrypted.

```js
const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const payload = jwt.verify(token, process.env.JWT_SECRET);   // throws if invalid or expired
```

## Cookies

```js
res.cookie('token', token, { httpOnly: true, secure: isProd, sameSite: 'lax', maxAge: 7 * 864e5 });
res.clearCookie('token');
```

- `httpOnly`: JavaScript can't read it (limits XSS theft).
- `secure`: HTTPS only.
- `sameSite`: limits cross-site sending (CSRF defence). Cross-site setups need `none` plus `secure`.

## Middleware

```js
function requireAuth(req, res, next) {
  try {
    req.userId = jwt.verify(req.cookies.token, process.env.JWT_SECRET).sub;
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}
```

## Common mistakes

- Putting secrets in the payload.
- Using `jwt.decode` instead of `verify`.
- A weak or committed secret.
- No expiry.
- Storing tokens in localStorage without considering XSS.

## Interview questions

**1. What is in a JWT?**
Header, payload and signature, base64url encoded.

**2. Is the payload encrypted?**
No. It is signed, so it can't be changed unnoticed, but anyone can read it.

**3. Sessions vs JWT?**
Sessions are stored on the server and easy to revoke; JWTs are stateless and harder to revoke.

**4. What does httpOnly do?**
Prevents client-side scripts from reading the cookie.

**5. What is CSRF?**
Another site causing your browser to send an authenticated request; SameSite cookies and tokens defend against it.

## Key points

- Verify, don't just decode.
- httpOnly, secure, sameSite.
- Short enough expiry.
- Secrets in env variables.
