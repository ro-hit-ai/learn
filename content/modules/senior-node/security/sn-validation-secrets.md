# Input validation and secrets

## 5-minute revision card

**Key rules**

- Validate everything that crosses a boundary.
- Reject unknown fields where it matters.
- Check configuration at startup.
- Hash passwords with a slow salted function.
- Rotate secrets that may have leaked.

**3 gotchas**

- Coercion can turn "false" into true.
- Removing a secret in a new commit leaves it in history.
- Comparing secrets with === can leak timing.

**3 interview one-liners**

- *Parse, don't just check?* Use the validated output, not the raw input.
- *Password hashing?* Argon2id, scrypt or bcrypt with a per-user salt.
- *Where secrets?* Environment or a secret manager, never source code.

---

**Track:** Senior · **Level:** CORE. Uses zod, which MERN Sprint already depends on.

## Mental model

A **customs desk**: nothing enters without being checked against the declaration, and valuables live in a safe, not on the noticeboard.

## Boundary

```text
untrusted bytes -> parse -> schema -> typed value -> business logic
```

## Coercion trap

```js
console.log(Boolean('false'), Number(''), Number('  '));   // -> true 0 0
```

## Password hashing with Node

```js
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const salt = randomBytes(16);
const hash = scryptSync('correct horse', salt, 32);
console.log(timingSafeEqual(hash, scryptSync('correct horse', salt, 32)));   // -> true
console.log(hash.equals(scryptSync('wrong', salt, 32)));   // -> false
```

## A strict schema

```js
// Not run here: uses the zod package, tried in the lab
import { z } from 'zod';
const signup = z.strictObject({ email: z.email(), password: z.string().min(12) });
```

## Common mistakes

- - Validating in the client only.
- - Fast hashes such as plain SHA-256 for passwords.
- - Default secrets in production.
- - Logging configuration objects.
- - Using the raw body after validating.

## Interview questions

**1. Where do you validate?**
At every trust boundary: requests, queues, files, third-party responses and configuration.

**2. How store passwords?**
A slow, salted, memory-hard function with tuned parameters.

**3. What if a secret is committed?**
Revoke and rotate it immediately, then clean history and review access.

**4. Why timingSafeEqual?**
It compares in constant time so differences do not leak.

**5. Why fail at startup?**
A misconfigured service should not run and fail later in obscure ways.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const env = { DEBUG: 'false', PORT: '0x10' };
console.log(env.DEBUG ? 'on' : 'off', Number(env.PORT));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
on 16
```

Any non-empty string is truthy, and `Number` accepts hexadecimal. Parse configuration explicitly.
