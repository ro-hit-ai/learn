# Web security basics

Assume every input is hostile. A few habits block most common attacks.

## Mental model

Security is **layers of an onion**, not one wall: validation, authentication, authorisation, safe output, limits, updates. When one layer fails, another still holds.

## Common risks

| Risk | Defence |
|---|---|
| Broken access control | check ownership on every request |
| Injection | validate types; never build queries from raw input |
| XSS | let React escape; avoid `dangerouslySetInnerHTML` |
| CSRF | SameSite cookies, CSRF tokens when cross-site |
| Weak authentication | bcrypt, rate limits, secure cookies |
| Vulnerable dependencies | `npm audit`, updates |
| Misconfiguration | no stack traces, no default secrets |

## Middleware

```js
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

app.use(helmet());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));
app.use(express.json({ limit: '100kb' }));
```

## Secrets

Environment variables only. If a secret is committed or shared, **rotate it**: deleting the line is not enough.

## Logging

Log failures and unusual activity, never passwords or tokens.

## Common mistakes

- Trusting client-side checks.
- Secrets in Git history or screenshots.
- Detailed errors in production.
- No rate limit on login.
- Ignoring audit warnings entirely, or blindly forcing upgrades.

## Interview questions

**1. What is XSS?**
Injecting script that runs in other users' browsers.

**2. How does React help against XSS?**
It escapes values in JSX by default.

**3. What is rate limiting for?**
Slowing brute force and abuse.

**4. What does helmet do?**
Sets security-related HTTP headers.

**5. What do you do with a leaked secret?**
Revoke and replace it immediately.

## Key points

- Validate and authorise on the server.
- Headers and rate limits.
- Rotate leaked secrets.
- Keep dependencies updated.
