# Milestone 2: authentication

## 5-minute revision card

**Key rules**

- Hash with bcrypt; never store or log passwords.
- httpOnly cookie, secure in production.
- Same message for unknown email and wrong password.
- Normalise emails.
- Never return the hash.

**3 gotchas**

- Forgetting `await` on `bcrypt.compare`.
- `jwt.decode` instead of `jwt.verify`.
- Case differences creating two accounts.

**3 interview one-liners**

- *Why httpOnly?* Scripts cannot read the token.
- *Why generic errors?* To avoid revealing which emails exist.
- *Logout with JWT?* Clear the cookie; revocation needs server state.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **bouncer with a stamp**: checks identity once, stamps your hand with something hard to forge, and checks the stamp at every door.

## Checkpoints

1. User model with a unique email.
2. Register with validation; 409 on duplicates.
3. Login, logout, me.
4. `requireAuth` setting `req.userId`.

## Flow

```text
login -> verify hash -> sign token {sub} -> Set-Cookie (httpOnly)
next request -> cookie -> verify -> req.userId
```

## Normalising

```js
const normalise = (email) => email.trim().toLowerCase();
console.log(normalise('  Asha@Example.COM '));   // -> asha@example.com
```

Also catch the duplicate key error (11000): two simultaneous registrations can both pass an existence check.

## Common mistakes

- - Relying only on a prior `exists` check.
- - Long-lived tokens with no expiry.
- - Secrets committed to Git.
- - Different timing or messages that reveal accounts.
- - Trusting a user id from the body.

## Interview questions

**1. Walk through your login flow.**
Validate input, find by normalised email, compare the bcrypt hash, sign a short claim, set an httpOnly cookie, return only public fields.

**2. How do you prevent brute force?**
Rate limiting per account and address, slow hashing, monitoring.

**3. Cookie or localStorage?**
httpOnly cookies resist script theft but need CSRF care; localStorage is exposed to XSS.

**4. How do you revoke a JWT?**
Short lifetimes plus refresh tokens or a server-side version or blocklist.

**5. Why a unique index as well as a check?**
Only the database can enforce uniqueness under concurrency.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const verify = async () => false;
const user = verify();
console.log(typeof user.then);
console.log(user ? 'allowed' : 'denied');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
function
allowed
```

Without `await`, a promise is tested, and every promise is truthy.
