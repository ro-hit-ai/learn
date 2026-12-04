# Design: URL shortener

## 5-minute revision card

**Key rules**

- Reads dwarf writes: cache the lookup.
- Codes must be unique and hard to guess if private.
- 302 keeps analytics; 301 is cached by browsers.
- Record clicks asynchronously.
- Check destinations for abuse.

**3 gotchas**

- Hash truncation without handling collisions.
- Sequential codes that reveal volume and allow scraping.
- A synchronous analytics write on every redirect.

**3 interview one-liners**

- *Why base62?* Short strings from letters and digits.
- *Seven characters give?* About 3.5 trillion codes.
- *Hot link?* Served from cache or the edge.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **coat check**: hand over a long coat, receive a short ticket. Fetching by ticket happens far more often than checking in, and two coats must never share a number.

## Requirements

Create a short link (optional custom alias and expiry), redirect, count clicks. Non-functional: redirects fast and highly available; links durable.

## Estimates

```js
const writes = 100_000_000 / (30 * 86400);
console.log(Math.round(writes), Math.round(writes * 100));   // -> 39 3858
console.log(62 ** 7);   // -> 3521614606208
console.log((100_000_000 * 12 * 5 * 500) / 1e12);   // -> 3
```

100M new links a month: about 40 writes and 4,000 reads per second; 5 years is about 3 TB at 500 bytes each.

## API and data

```text
POST /links {url, alias?, expiresAt?} -> {code}
GET  /{code} -> 302 Location
Link {code (key), url, ownerId, createdAt, expiresAt}
```

## Architecture

```text
browser -> LB -> redirect service -> cache -> link store (sharded by code)
                      |
                      +-> click queue -> aggregator -> analytics store
create service -> ID range allocator
```

## Code generation

| Method | Note |
|---|---|
| counter + base62 | unique; hand out ranges to servers; guessable unless scrambled |
| random + unique insert | simple; retry on collision |
| hash of URL | same URL same code; must handle collisions |

## Failure and abuse

Cache protects the store; rate limit creation; scan or block bad domains; expired codes return 404 or 410.

## Common mistakes

- - One global counter as a bottleneck.
- - No collision handling.
- - Reusing deleted codes.
- - Counting clicks inline.
- - Ignoring malicious links.

## Interview questions

**1. How generate unique codes at scale?**
Allocate counter ranges to each server and encode in base62, or use random codes with a unique constraint and retry.

**2. 301 or 302?**
302 when you want every click to reach you; 301 lets clients cache and reduces load.

**3. How handle a viral link?**
Edge and in-memory caching with a short TTL, and asynchronous click counting.

**4. How would custom aliases work?**
Same table with a unique key, reserved words and length rules.

**5. How shard?**
By code, since the main query is by code.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz';
let n = 71, out = '';
while (n > 0) { out = alphabet[n % 36] + out; n = Math.floor(n / 36); }
console.log(out);
console.log((71).toString(36));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1z
1z
```

71 is 1 x 36 + 35, and the 36th symbol (index 35) is z.
