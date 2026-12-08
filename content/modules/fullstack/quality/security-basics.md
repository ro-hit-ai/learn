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

## What helmet's headers do

Headers are instructions to the **browser**. They don't protect your API from curl or a script, but they stop a browser from being tricked into misusing your site. These are the headers `helmet()` (version 8) sets by default, checked with `curl -I` (`curl.exe -I` in PowerShell):

| Header | What it tells the browser |
|---|---|
| `Content-Security-Policy: default-src 'self'; ...` | load scripts, styles and images only from your own site (plus a few listed exceptions). The strongest defence against injected scripts, and the one most likely to block something you need. |
| `Strict-Transport-Security: max-age=31536000; includeSubDomains` | use HTTPS for this site for a year, even if someone types `http://` |
| `X-Content-Type-Options: nosniff` | trust the `Content-Type`; never guess that an uploaded text file is a script |
| `X-Frame-Options: SAMEORIGIN` | other sites can't show your pages in an iframe (stops clickjacking); CSP's `frame-ancestors 'self'` does the same for newer browsers |
| `Referrer-Policy: no-referrer` | don't send your page URLs, which may contain ids, to other sites |
| `Cross-Origin-Opener-Policy: same-origin` | a page from another site that opened yours (or that you opened) can't reach your window |
| `Cross-Origin-Resource-Policy: same-origin` | other sites can't embed your files, such as images, in their pages |
| `Origin-Agent-Cluster: ?1` | ask the browser to keep your site in its own process |
| `X-DNS-Prefetch-Control: off` | don't look up the domains of links in advance (a small privacy gain) |
| `X-Download-Options: noopen` | old Internet Explorer only: don't open downloads directly |
| `X-Permitted-Cross-Domain-Policies: none` | old Flash and PDF plugins: no cross-domain access |
| `X-XSS-Protection: 0` | switches **off** an old, buggy browser filter; CSP replaces it |
| removes `X-Powered-By: Express` | stops advertising which framework you use |

If CSP blocks something legitimate, change only that directive; the other defaults stay:

```js
app.use(helmet({
  contentSecurityPolicy: {
    directives: { 'img-src': ["'self'", 'data:', 'https://images.example.com'] },
  },
}));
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
