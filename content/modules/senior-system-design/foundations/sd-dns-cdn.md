# DNS and CDN

## 5-minute revision card

**Key rules**

- DNS answers are cached for their TTL.
- Lower TTLs before a planned change.
- A CDN serves from a location near the user.
- Version asset file names and cache them for long.
- Never cache private responses in shared caches.

**3 gotchas**

- Expecting a DNS change to apply instantly.
- A shared cache storing one user's page for another.
- Caching HTML for a year.

**3 interview one-liners**

- *What does a CDN cut?* Distance, origin load and bandwidth cost.
- *Best invalidation?* A new file name.
- *`private` vs `public`?* Only the browser may store it versus shared caches too.

---

**Track:** Senior · **Level:** CORE.

## Mental model

DNS is a **phone directory** that people photocopy and keep for a while. A CDN is a chain of **neighbourhood shops** stocking the popular goods so nobody travels to the factory.

## Lookup

```text
browser cache -> OS -> resolver -> root -> .com -> authoritative server
                           ^ answer cached for TTL seconds
```

## Request through a CDN

```text
user -> edge (hit)  -> response
user -> edge (miss) -> origin -> edge stores -> response
```

## Cache headers

| Content | Header idea |
|---|---|
| `app.9f2c1.js` | `public, max-age=31536000, immutable` |
| `index.html` | `no-cache` (revalidate) |
| account page | `private, no-store` |

`s-maxage` sets the lifetime for shared caches only. `stale-while-revalidate` serves the old copy while fetching a new one.

## Cache keys

The key is usually method, host and path plus chosen query parameters and headers. Too many variations destroy the hit rate; too few mix up responses.

```js
const key = (url, keep) => {
  const u = new URL(url);
  const q = keep.filter((k) => u.searchParams.has(k)).map((k) => `${k}=${u.searchParams.get(k)}`).join('&');
  return u.pathname + (q ? `?${q}` : '');
};
console.log(key('https://a.test/p?utm=x&page=2', ['page']));   // -> /p?page=2
```

## Routing users

GeoDNS or anycast sends users to a nearby location; health checks remove unhealthy ones.

## Common mistakes

- - Long TTLs right before a migration.
- - Purging everything on each release.
- - Caching responses that set cookies.
- - Ignoring the origin's capacity for misses.
- - Forgetting compression and image sizing.

## Interview questions

**1. What happens when you type a URL?**
DNS resolution, connection and TLS setup, an HTTP request possibly answered by a CDN or reaching the origin, then parsing and rendering.

**2. How do you release new assets safely?**
Content-hashed file names cached long, with HTML revalidated so it points to the new names.

**3. What is a cache stampede at the edge?**
Many misses for one expired object hitting the origin together; request coalescing or serving stale helps.

**4. Can a CDN help dynamic content?**
Yes: connection reuse, edge logic and very short caching of shared responses.

**5. Push versus pull CDN?**
You upload content in advance versus the edge fetches it on first request.
