# Passwords: hashing with bcrypt

Never store passwords. Store a **hash** that can verify a password but can't be turned back into it.

## Mental model

Hashing is a **meat grinder**: easy to put the steak in, impossible to get it back. To check a password you grind the attempt the same way and compare. A **salt** is a different spice for every customer, so identical passwords look different.

## Hashing vs encryption

Encryption is reversible with a key. Hashing is one-way.

## bcrypt

```js
import bcrypt from 'bcryptjs';

const passwordHash = await bcrypt.hash(password, 12);   // salt is built in
const ok = await bcrypt.compare(attempt, passwordHash);
```

The cost factor (12) makes each guess slow, which hurts attackers far more than users. Fast hashes such as SHA-256 alone are unsuitable.

## Register and login

```js
const user = await User.findOne({ email });
if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
  return res.status(401).json({ error: 'Email or password is incorrect' });
}
```

One message for both failures prevents discovering which emails exist.

## Also

Require a reasonable minimum length, rate-limit login attempts, never log passwords, and never send the hash to the client. bcrypt only uses the first 72 bytes.

## Common mistakes

- Storing or logging plain passwords.
- Comparing hashes with `===` after hashing again (salts differ).
- Forgetting `await` on compare: a promise is truthy, so every password passes.
- Different errors for unknown email and wrong password.
- Returning the user document with its hash.

## Interview questions

**1. Why hash instead of encrypt?**
The server never needs the original password, and hashes cannot be reversed with a key.

**2. What is a salt?**
Random data mixed into each hash so equal passwords produce different hashes.

**3. Why is bcrypt deliberately slow?**
To make brute-force attacks expensive.

**4. What happens if you forget await on bcrypt.compare?**
The condition tests a promise, which is truthy, so authentication is bypassed.

**5. Why use a generic login error?**
To avoid revealing which accounts exist.

## Key points

- bcrypt hash and compare.
- Always await.
- Generic failure message.
- Never expose hashes.
