# Load balancing (L4/L7) and reverse proxies

## 5-minute revision card

**Key rules**

- L4 routes connections; L7 routes requests using their content.
- Health checks remove bad instances.
- Keep services stateless to avoid stickiness.
- The balancer itself must be redundant.
- Drain connections before removing a server.

**3 gotchas**

- Round robin with very uneven request costs.
- Health checks that pass while the database is unreachable, or fail every instance at once.
- Losing the client IP behind a proxy.

**3 interview one-liners**

- *Reverse proxy?* A server that receives requests on behalf of backends.
- *Least connections?* Send work to the instance with the fewest open requests.
- *TLS termination?* Decrypting at the proxy instead of each backend.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **receptionist**. At layer 4 they send each phone line to a desk without listening. At layer 7 they hear the request and send billing to billing.

## Where it sits

```text
            +----------------+      +-> app 1  (healthy)
clients --> | load balancer  | -----+-> app 2  (healthy)
            | TLS, routing   |      +-x app 3  (failing check)
            +----------------+
```

| | L4 | L7 |
|---|---|---|
| sees | IPs and ports | path, headers, cookies |
| cost | very low | higher |
| can do | pass-through | path routing, retries, caching, auth |

## Algorithms

- **Round robin**: simple; assumes equal requests.
- **Weighted**: bigger machines get more.
- **Least connections**: adapts to slow requests.
- **Hash** (client or key): keeps related requests together.
- **Power of two choices**: pick two at random, use the less loaded.

```js
function roundRobin(list) { let i = 0; return () => list[i++ % list.length]; }
const next = roundRobin(['a', 'b']);
console.log(next(), next(), next());   // -> a b a
```

## Sticky sessions

Pinning a user to one instance hides state in memory. When that instance dies, the state dies. Prefer a shared session store or signed tokens.

## Client information

Proxies add `X-Forwarded-For` and `X-Forwarded-Proto`. Trust them only from your own proxy.

## Common mistakes

- - A single balancer with no standby.
- - Retrying non-idempotent requests at the proxy.
- - No connection draining on deploy.
- - Trusting forwarded headers from anyone.
- - Timeouts longer at the backend than at the proxy.

## Interview questions

**1. L4 versus L7?**
L4 balances transport connections cheaply; L7 understands HTTP so it can route by content, retry and apply policies.

**2. Which algorithm for requests with very different durations?**
Least outstanding requests, or power of two random choices, rather than plain round robin.

**3. How do you deploy without dropping requests?**
Mark an instance unready, drain in-flight requests, replace it, wait for readiness, then continue.

**4. Liveness versus readiness?**
Liveness asks whether to restart the process; readiness asks whether to send it traffic.

**5. How is the balancer made highly available?**
Redundant instances with failover addresses, DNS or anycast, often as a managed service.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const servers = [{ id: 'a', open: 4 }, { id: 'b', open: 1 }, { id: 'c', open: 1 }];
const pick = servers.reduce((best, s) => (s.open < best.open ? s : best));
console.log(pick.id);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
b
```

With a strict less-than comparison the first of the tied minimums wins.
