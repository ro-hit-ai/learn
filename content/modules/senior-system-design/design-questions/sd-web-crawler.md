# Design: web crawler

## 5-minute revision card

**Key rules**

- Respect robots rules and rate limits per host.
- Normalise URLs before deduplicating.
- Queue per host for politeness.
- Detect duplicate content by hash.
- Guard against traps.

**3 gotchas**

- Infinite calendars and session ids creating endless URLs.
- Hammering one host from many workers.
- Fetching internal network addresses (SSRF).

**3 interview one-liners**

- *Frontier?* The queue of URLs waiting to be fetched.
- *Bloom filter?* Compact "probably seen" set with false positives.
- *Politeness?* Limiting requests per host.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **postman exploring a city** with a to-visit list: never rings the same door twice, waits between calls on one street and obeys "no entry" signs.

## Requirements

Start from seeds, fetch pages, extract links, store content, revisit over time.

## Estimates

```js
const pages = 1_000_000_000;
console.log(Math.round(pages / (30 * 86400)));   // -> 386
console.log((pages * 100_000) / 1e12);   // -> 100
```

A billion pages a month is about 390 fetches a second and 100 TB at 100 KB each.

## Architecture

```text
seeds -> frontier (priority + per-host queues) -> fetchers -> DNS cache
             ^                                       |
             |                                 content store
        URL filter + seen set <- link extractor <----+
```

## Normalising

```js
function normalise(u) {
  const url = new URL(u);
  url.hash = '';
  url.searchParams.sort();
  return url.toString();
}
console.log(normalise('HTTP://Example.com:80/a?b=2&a=1#top'));   // -> http://example.com/a?a=1&b=2
```

## Traps

Limit depth, URL length and pages per host; detect repeating patterns.

## Recovery

Persist the frontier and checkpoints; fetching is safe to repeat.

## Common mistakes

- - Ignoring robots rules.
- - Global queue without host limits.
- - No timeouts or size caps.
- - Following redirects to private addresses.
- - Treating every URL variant as new.

## Interview questions

**1. How avoid fetching twice?**
Normalise URLs and check a seen set, possibly a Bloom filter in front of a store; hash content for mirrors.

**2. How stay polite?**
Assign each host to one queue with a minimum delay and honour robots rules.

**3. How distribute work?**
Partition by host so politeness and caches stay local.

**4. What does a Bloom filter risk?**
False positives: skipping a page never seen, but no false negatives.

**5. How decide revisit frequency?**
By observed change rate and importance.
