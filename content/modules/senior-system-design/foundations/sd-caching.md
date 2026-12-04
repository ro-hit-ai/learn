# Caching and invalidation

## 5-minute revision card

**Key rules**

- Cache what is read often and changes rarely.
- Cache-aside: read cache, miss, load, store.
- On write, update the database then delete the key.
- Every entry needs a TTL as a safety net.
- Plan for the cache being down.

**3 gotchas**

- Many requests rebuilding the same expired key.
- Updating cache and database in an order that leaves stale data for ever.
- Cache keys that ignore the user or tenant.

**3 interview one-liners**

- *Cache-aside vs write-through?* App loads on miss versus writes go through the cache.
- *LRU?* Evict the least recently used entry.
- *Negative caching?* Briefly caching "not found" to protect the source.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A cache is the **notes on your desk**: quick to read, limited space, and possibly out of date. The filing cabinet remains the truth.

## Layers

```text
browser -> CDN -> app memory -> shared cache -> database buffer -> disk
 fastest to reach <----------------------------> source of truth
```

## Patterns

| Pattern | Write path | Risk |
|---|---|---|
| cache-aside | db, then delete key | first read after write is slow |
| read-through | cache library loads | tied to the library |
| write-through | cache and db together | slower writes |
| write-behind | cache first, db later | loss if cache dies |

## A race worth knowing

```text
reader: miss -> reads old row ................ stores old value (stale!)
writer:              updates row -> deletes key
```

TTLs bound the damage; versioned keys or delayed second deletes shrink it.

## Stampede protection

Let only one caller rebuild; others wait for the same promise.

```javascript
function single(load) {
  const inflight = new Map();
  return (key) => {
    if (!inflight.has(key)) inflight.set(key, load(key).finally(() => inflight.delete(key)));
    return inflight.get(key);
  };
}
let loads = 0;
const get = single(async (k) => { loads++; return k.toUpperCase(); });
const [a, b] = await Promise.all([get('x'), get('x')]);
console.log(a, b, loads);   // -> X X 1
```

Also add random **jitter** to TTLs so keys do not expire together.

## Hit rate

Average cost is `hit x cacheTime + (1 - hit) x sourceTime`.

```js
const cost = (hit) => Math.round(hit * 1 + (1 - hit) * 101);
console.log(cost(0.9), cost(0.99));   // -> 11 2
```

## Common mistakes

- - Caching without a removal strategy.
- - Treating the cache as durable.
- - Huge values and hot keys.
- - No metric for hit rate.
- - Caching errors for a long time.

## Interview questions

**1. How do you keep cache and database consistent?**
Perfectly is hard; use cache-aside with deletes after writes, TTLs, and versioning or change streams where staleness matters.

**2. What is a hot key and how handle it?**
One key with a large share of traffic; replicate it, add a small in-process layer or split it.

**3. When not to cache?**
When data changes on nearly every read, must be exact, or the source is already fast enough.

**4. LRU versus LFU?**
Recency versus frequency; LFU keeps steadily popular items through bursts of one-off reads.

**5. What if the cache goes down?**
The database must survive or be protected by limits and degraded behaviour while the cache warms again.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const m = new Map([['a', 1], ['b', 2]]);
const v = m.get('a'); m.delete('a'); m.set('a', v);
console.log([...m.keys()].join());
console.log(m.keys().next().value);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
b,a
b
```

A Map keeps insertion order, so deleting and re-inserting marks a key as most recent and leaves the oldest first.
