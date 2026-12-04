# Redis patterns: cache, lock, pub/sub, streams

## 5-minute revision card

**Key rules**

- Take a lock with NX and an expiry.
- Release only your own lock, atomically.
- A lock with expiry can be lost: protect the resource too.
- Pub/sub forgets; streams remember.
- Use scripts for read-then-write.

**3 gotchas**

- Deleting without checking the token releases someone else's lock.
- A paused process may continue after its lock expired.
- Pub/sub subscribers miss messages while disconnected.

**3 interview one-liners**

- *Lock command?* SET key token NX PX ms.
- *Fencing token?* An increasing number the resource checks to reject stale holders.
- *Consumer group?* Shares stream entries among workers with acknowledgements.

---

**Track:** Senior · **Level:** CORE. **Redis commands were not run.** The lab tests run against a fake client.

## Mental model

A **meeting room booking with an automatic expiry**: your name is on it, you may cancel only your own, and if you overstay someone else may walk in.

## Lock (not run here)

```text
SET lock:report <random token> NX PX 10000
-- release: delete only if the value is still my token (a Lua script)
if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end
return 0
```

## Why the check matters

```js
const locks = new Map([['k', 'B']]);
const release = (token) => (locks.get('k') === token ? locks.delete('k') : false);
console.log(release('A'), release('B'));   // -> false true
```

## Messaging

```text
pub/sub : fire and forget, to whoever is listening now
streams : stored log, consumer groups, XACK, replay
```

## Common mistakes

- - Lock without expiry.
- - DEL without ownership check.
- - Believing a Redis lock gives absolute safety.
- - Using pub/sub for work that must not be lost.
- - Never trimming streams.

## Interview questions

**1. How implement a lock?**
SET with NX and PX using a random token, and release through an atomic compare-and-delete.

**2. What can still go wrong?**
Expiry during a pause or failover can give two holders; use fencing or database constraints.

**3. Pub/sub versus streams?**
Pub/sub delivers only to current subscribers; streams persist entries and support acknowledgements.

**4. How rate limit with Redis?**
Atomic increments with expiry or a script implementing a sliding window or bucket.

**5. What are Lua scripts for?**
Running several operations atomically on the server.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let value = null;
const setNx = (v) => (value === null ? ((value = v), 'OK') : null);
console.log(setNx('a'), setNx('b'), value);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
OK null a
```

Set-if-not-exists succeeds only for the first caller.
