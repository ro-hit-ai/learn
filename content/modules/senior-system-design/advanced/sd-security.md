# Security architecture

## 5-minute revision card

**Key rules**

- Validate at every trust boundary.
- Authenticate, then authorise each action.
- Give the least privilege that works.
- Encrypt in transit and at rest; manage keys.
- Log security events.

**3 gotchas**

- Trusting anything from inside the network.
- Authorisation only in the interface.
- Secrets in code, images or logs.

**3 interview one-liners**

- *STRIDE?* Spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege.
- *Defence in depth?* Several independent layers.
- *Zero trust?* Verify every request regardless of network.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **bank building**: a front door, a counter, a staff area and a vault. Passing one gate never grants the next.

## Trust boundaries

```text
internet | CDN/WAF | gateway | services | database
         ^         ^         ^          ^
         validate, authenticate, authorise, restrict at each line
```

## Threats to ask about

For each arrow in your diagram: who could pretend, change, deny, read, flood or gain more rights?

## Tokens and scopes

```js
const can = (token, action) => token.exp > 1000 && token.scopes.includes(action);
console.log(can({ exp: 2000, scopes: ['read'] }, 'read'), can({ exp: 2000, scopes: ['read'] }, 'write'));   // -> true false
```

## Data

Classify it, collect less, restrict who reads it, set retention, hash passwords with a slow algorithm, and keep keys separate from the data.

## Common mistakes

- - One administrator account for everything.
- - Database reachable from the internet.
- - No rotation plan.
- - Verbose errors in production.
- - Security reviewed only at the end.

## Interview questions

**1. How do you secure service to service calls?**
Mutual TLS or signed short-lived tokens, with authorisation per operation and restricted network paths.

**2. How do you store passwords?**
A slow, salted password hashing function such as argon2, scrypt or bcrypt.

**3. A key leaked: what now?**
Revoke and rotate, review its use, contain damage, notify as required and fix the path that leaked it.

**4. What is threat modelling?**
Listing assets, boundaries and likely attacks, then deciding mitigations before and during building.

**5. Authentication versus authorisation?**
Who you are versus what you may do.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const role = 'user';
const rules = { admin: ['read', 'write'], user: ['read'] };
console.log((rules[role] ?? []).includes('write'));
console.log((rules.guest ?? []).length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
false
0
```

Default deny: an unlisted action or role gets nothing.
