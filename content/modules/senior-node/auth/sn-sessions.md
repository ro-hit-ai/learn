# Sessions in production

## 5-minute revision card

**Key rules**

- The cookie holds a random id; the data stays on the server.
- HttpOnly, Secure and SameSite.
- New id at login and privilege change.
- Both idle and absolute expiry.
- Logout deletes server state.

**3 gotchas**

- The default in-memory store is not for production.
- Keeping the old id after login allows session fixation.
- SameSite helps with CSRF but is not the only defence for every setup.

**3 interview one-liners**

- *Sessions vs JWT?* Server state that is easy to revoke versus self-contained tokens.
- *HttpOnly stops?* Script reading the cookie.
- *Fixation fix?* Regenerate the id at login.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **cloakroom ticket**: the ticket is meaningless by itself; the coat stays behind the counter and the ticket can be cancelled at once.

## Flow

```text
login -> new random id -> store {userId, expiry} -> Set-Cookie
request -> cookie id -> lookup -> check idle and absolute expiry
logout -> delete from store, clear cookie
```

## Strong ids

```js
const { randomBytes } = require('node:crypto');
const id = randomBytes(32).toString('base64url');
console.log(id.length, id !== randomBytes(32).toString('base64url'));   // -> 43 true
```

## Cookie line

```text
Set-Cookie: sid=...; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=...
```

## Across instances

Keep sessions in a shared store such as Redis or MongoDB with a time-to-live.

## Common mistakes

- - Predictable ids.
- - Sessions that never end.
- - Sensitive data inside the cookie.
- - Not rotating on login.
- - Logout only on the client.

## Interview questions

**1. How do server sessions work?**
A random identifier in a cookie maps to data stored on the server.

**2. What is session fixation?**
An attacker plants a known id before login; regenerating it prevents this.

**3. Which cookie flags?**
HttpOnly, Secure, SameSite, with sensible path and lifetime.

**4. How log out everywhere?**
Delete all sessions for the user, indexed by user id.

**5. How defend against CSRF?**
SameSite cookies, anti-CSRF tokens and origin checks.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const header = 'a=1; sid=xyz=; theme=dark';
const cookies = Object.fromEntries(header.split('; ').map((p) => p.split('=')));
console.log(cookies.sid);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
xyz
```

Splitting on every `=` truncates values containing one. Split only at the first, or use a cookie library.
