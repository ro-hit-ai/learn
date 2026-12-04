# Design: Pastebin

## 5-minute revision card

**Key rules**

- Metadata in a database, content in object storage.
- Content is immutable.
- Check expiry on read, delete later.
- Serve public content through a CDN.
- Limit size and rate.

**3 gotchas**

- Large blobs in database rows.
- CDN serving a paste after it expired or was deleted.
- Guessable ids for unlisted pastes.

**3 interview one-liners**

- *Why object storage?* Cheap, durable and built for blobs.
- *Lazy expiry?* Hide on read, clean up in the background.
- *Unlisted?* Access by an unguessable link.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **library with a card catalogue**: small cards describe the books; the books sit on cheap shelves.

## Requirements

Create a text paste with optional expiry and visibility; read by link; delete own pastes.

## Estimates

```js
const perDay = 1_000_000, kb = 10;
console.log((perDay * kb * 1000) / 1e9);   // -> 10
console.log((perDay * kb * 1000 * 365) / 1e12);   // -> 3.65
```

10 GB a day, about 3.7 TB a year before replication.

## API and data

```text
POST /pastes {content, expiresIn?, visibility} -> {id}
GET  /pastes/{id}
Paste {id, ownerId, objectKey, size, visibility, createdAt, expiresAt}
```

## Architecture

```text
write: client -> API -> object storage (content) + database (metadata)
read:  client -> CDN -> API -> metadata (cache) -> object storage
cleanup: scheduled job -> expired metadata -> delete objects
```

## Ordering writes

Write the object first, then the metadata. A failure leaves an orphan object, which cleanup removes; the reverse leaves a record pointing at nothing.

## Expiry and caching

Cache lifetime must not exceed time to expiry.

```js
const maxAge = (expiresAt, now, cap = 3600) => Math.max(0, Math.min(cap, expiresAt - now));
console.log(maxAge(10_000, 0), maxAge(500, 0), maxAge(100, 200));   // -> 3600 500 0
```

## Common mistakes

- - Scanning the whole table to expire.
- - Caching private content publicly.
- - No maximum size.
- - Rendering user content as HTML.
- - Forgetting abuse reporting.

## Interview questions

**1. Where do you store the content?**
Object storage, referenced by metadata in a database.

**2. How do you expire millions of items?**
Index on expiry with batched deletion, or store lifecycle rules, with checks on read.

**3. How protect private pastes?**
Authorisation on every read and no shared caching.

**4. How avoid cross-site scripting?**
Serve as plain text or escape, ideally from a separate domain.

**5. What would you cache?**
Popular metadata and public content.
