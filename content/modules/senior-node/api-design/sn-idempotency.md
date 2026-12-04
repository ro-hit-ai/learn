# Idempotency

## 5-minute revision card

**Key rules**

- Repeating an idempotent request has the same effect as once.
- The client creates one key per intent.
- Store the key with the result.
- Make claiming the key atomic.
- Reject a key reused with different data.

**3 gotchas**

- A check followed by an insert is a race.
- A new key on every retry defeats the purpose.
- Caching a temporary failure forever blocks retries.

**3 interview one-liners**

- *Idempotent by definition?* GET, PUT and DELETE; not POST.
- *Why needed?* A timeout does not tell the client whether it worked.
- *Atomic claim?* A unique index or set-if-not-exists.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Pressing a **lift button** five times calls one lift. An order button should behave the same way.

## Flow

```text
request + key
  claim key (atomic)
    new        -> run, store response
    in progress-> 409 or wait
    done       -> return stored response
    other body -> 422
```

## Set versus add

```js
let total = 0;
const add = () => (total += 10);
const set = () => (total = 10);
add(); add(); console.log(total);   // -> 20
set(); set(); console.log(total);   // -> 10
```

## Unique constraint

In MongoDB a unique index on `(userId, key)` makes the second insert fail, which is the atomic claim.

## Common mistakes

- - Keys shared between users.
- - No expiry of stored keys.
- - Side effects before claiming.
- - Different response on replay.
- - Assuming the network delivers once.

## Interview questions

**1. What does idempotent mean?**
Performing the operation several times leaves the same effect as performing it once.

**2. How make POST safe to retry?**
Accept an idempotency key, claim it atomically, store and replay the result.

**3. What about concurrent duplicates?**
The second sees the claim and waits or receives a conflict.

**4. What if the first attempt crashed midway?**
Use transactions or recorded steps so it can resume or be released after a timeout.

**5. Where else does it matter?**
Queue consumers, webhooks and payment calls.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const claimed = new Set();
async function pay(key) { if (claimed.has(key)) return 'duplicate'; await null; claimed.add(key); return 'charged'; }
Promise.all([pay('k'), pay('k')]).then((r) => console.log(r.join()));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
charged,charged
```

Both checked before either claimed. Claim first, synchronously or with an atomic database operation.
