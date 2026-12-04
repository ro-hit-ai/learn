# Design: rate limiter

## 5-minute revision card

**Key rules**

- The check must add very little latency.
- Update counters atomically.
- Rules are data, reloadable without deploys.
- Decide fail-open or fail-closed per rule.
- Return limit, remaining and retry information.

**3 gotchas**

- A central store crossed on another continent.
- Hot keys on one shard.
- Rules that cannot be explained to the customer.

**3 interview one-liners**

- *Where to put it?* At the gateway or as middleware, backed by a shared store.
- *Atomicity?* A single script or atomic increment with expiry.
- *Approximate OK?* Often yes; say how far.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Ticket inspectors at many doors** sharing one ledger, or each carrying a share of the day's tickets to avoid running to the ledger every time.

## Requirements

Limit by user, key or IP per rule; under a few milliseconds; works across many servers; clear 429 responses.

## Estimates

```js
const rps = 50_000, bytesPerKey = 100, activeKeys = 5_000_000;
console.log((activeKeys * bytesPerKey) / 1e6);   // -> 500
console.log(rps / 10_000);   // -> 5
```

About 500 MB of counters; 50k checks a second is a handful of cache shards.

## Architecture

```text
request -> gateway --check(key, rule)--> limiter store (sharded by key)
              |  allowed -> service
              |  denied  -> 429 + Retry-After
        rules cache <- rules database <- admin
```

## Exactness versus cost

| Approach | Calls | Accuracy |
|---|---|---|
| check central store each request | 1 | exact |
| local buckets with a share of the limit | 0 | rough |
| local, synced every second | small | bounded overshoot |

## Failure

If the store is unreachable: fail open for ordinary reads (with a local safety limit), closed for expensive or sensitive actions.

## Common mistakes

- - Read then write counters.
- - No local fallback.
- - Same limit everywhere.
- - Unbounded keys without expiry.
- - No visibility into who is throttled.

## Interview questions

**1. Design a distributed rate limiter.**
Token bucket state per key in a sharded in-memory store updated by an atomic script, rules cached at the gateway, 429 with headers, and a defined failure mode.

**2. How avoid the extra network hop?**
Grant each node leases of tokens, accepting some inaccuracy.

**3. How handle one huge customer key?**
Split its quota into sub-keys across shards.

**4. What about clock differences?**
Use the store's time inside the atomic operation.

**5. How do you test limits?**
With an injected clock and load tests that check allowed counts.
