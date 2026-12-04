# JWT refresh token rotation

## 5-minute revision card

**Key rules**

- Access tokens live briefly.
- A refresh token is used once.
- Reuse of an old one revokes the family.
- Store only hashes of refresh tokens.
- Pin the accepted signing algorithm.

**3 gotchas**

- A JWT payload is readable by anyone.
- Two tabs refreshing at once can look like theft.
- Tokens in localStorage are readable by injected script.

**3 interview one-liners**

- *Why rotate?* A stolen token becomes detectable and short lived.
- *Token family?* All refresh tokens descended from one login.
- *Decode vs verify?* Only verification checks the signature.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **single-use ticket that prints the next one**. If an already used ticket shows up again, someone copied it, so the whole booklet is cancelled.

## Rotation

```text
login      -> R1
refresh R1 -> R2   (R1 marked used)
refresh R2 -> R3
refresh R1 again -> reuse! revoke R1..R3
```

## A payload is not secret

```js
const part = Buffer.from(JSON.stringify({ sub: 'u1', role: 'user' })).toString('base64url');
console.log(Buffer.from(part, 'base64url').toString());
// output:
//   {"sub":"u1","role":"user"}
```

## Signature

```js
const { createHmac, timingSafeEqual } = require('node:crypto');
const sign = (d) => createHmac('sha256', 'k'.repeat(32)).update(d).digest();
console.log(timingSafeEqual(sign('a.b'), sign('a.b')), sign('a.b').equals(sign('a.c')));   // -> true false
```

Use a maintained library for real JWTs.

## Common mistakes

- - Long-lived access tokens.
- - Accepting whatever algorithm the header names.
- - Storing raw refresh tokens.
- - No revocation path.
- - Sensitive data in the payload.

## Interview questions

**1. Why two tokens?**
A short access token limits damage; a revocable refresh token keeps users signed in.

**2. What is refresh rotation?**
Each refresh returns a new token and invalidates the previous one.

**3. What is reuse detection?**
Presentation of an invalidated token signals compromise and revokes the family.

**4. Where store tokens in browsers?**
HttpOnly secure cookies are preferred for refresh tokens.

**5. How revoke an access token early?**
Keep lifetimes short or check a deny list or token version.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const token = ['eyJhbGciOiJub25lIn0', 'eyJyb2xlIjoiYWRtaW4ifQ', ''].join('.');
const read = (i) => JSON.parse(Buffer.from(token.split('.')[i], 'base64url'));
console.log(read(0).alg, read(1).role);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
none admin
```

Anyone can write such a token. Code that only decodes, or accepts `none`, would grant admin.
