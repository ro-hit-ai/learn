# Caching with Redis

## 5-minute revision card

**Key rules**

- The database remains the truth.
- Every entry gets a time to live.
- Invalidate after the write succeeds.
- Cache failures must not break requests.
- Namespace and version your keys.

**3 gotchas**

- Many requests missing at once can crush the database.
- Caching "not found" matters, and so does expiring it quickly.
- A key without the user in it can leak one user's data to another.

**3 interview one-liners**

- *Cache-aside?* Read cache, on miss load and fill.
- *Stampede fix?* Share one load per key, plus jittered expiry.
- *Eviction?* Redis removes keys by policy when memory is full.

---

**Track:** Senior · **Level:** CORE. No Redis server is available to the author, so Redis commands were **not run**. The lab uses an injected client and is tested with a fake.

## Mental model

A **notepad beside the filing cabinet**: quick to read, may be out of date, and must be thrown away when the file changes.

## Cache-aside

```text
read:  GET key -> hit? return
                  miss -> database -> SET key value EX ttl -> return
write: database -> DEL key
```

## With a client such as ioredis

```js
// Not run here: needs Redis
async function read(redis, key, load) {
  const cached = await redis.get(key);
  if (cached !== null) return JSON.parse(cached);
  const value = await load();
  await redis.set(key, JSON.stringify(value), 'EX', 60);
  return value;
}
```

## Serialisation surprises

```js
const back = JSON.parse(JSON.stringify({ at: new Date(0), n: undefined }));
console.log(typeof back.at, 'n' in back);   // -> string false
```

## Jitter

Add a small random amount to each TTL so many keys do not expire together.

## Common mistakes

- - No expiry.
- - Deleting the cache before the write commits.
- - Treating Redis errors as fatal.
- - Huge values.
- - KEYS in production.

## Interview questions

**1. Explain cache-aside.**
The application checks the cache, loads from the database on a miss and stores the result with expiry.

**2. How keep it consistent?**
Invalidate after writes and accept bounded staleness with a time to live.

**3. What is a cache stampede?**
Many concurrent misses for a hot key hitting the database together.

**4. Write-through versus write-behind?**
Updating cache and store together, versus writing to the store later.

**5. What should not be cached?**
Data that must be exact at read time or sensitive data without careful keys and expiry.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const inflight = new Map();
let loads = 0;
const load = (k) => { if (!inflight.has(k)) inflight.set(k, Promise.resolve(++loads).finally(() => inflight.delete(k))); return inflight.get(k); };
Promise.all([load('a'), load('a'), load('b')]).then((r) => console.log(r.join(), loads));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1,1,2 2
```

The second call for `a` reuses the promise already in flight.
