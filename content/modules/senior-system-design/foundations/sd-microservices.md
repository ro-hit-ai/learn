# Microservices vs monolith and service discovery

## 5-minute revision card

**Key rules**

- Start with a modular monolith unless there is a clear reason.
- A service owns its data.
- Split along business capabilities.
- Every network call can fail or be slow.
- Independent deployment is the point.

**3 gotchas**

- A distributed monolith: services that must release together.
- Two services writing one database.
- Long synchronous call chains.

**3 interview one-liners**

- *Why split?* Independent teams, deploys and scaling.
- *Cost?* Network failure, data consistency and operations.
- *Discovery?* Finding current addresses of service instances.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **single restaurant kitchen** versus a **food court**. The court lets stalls change menus independently, but a meal from three stalls needs runners, and any stall can be closed.

## Compare

```text
monolith                      services
+-------------------+         [orders] -> [payments]
| orders | payments |            |            |
| users  | search   |          (own db)    (own db)
+---------+---------+
          db                  network between everything
```

| | modular monolith | microservices |
|---|---|---|
| calls | function calls | network |
| transactions | local | sagas |
| deploy | together | independently |
| needs | discipline | platform and observability |

## Discovery

```text
instances register -> registry <- caller asks (client-side)
or:  caller -> stable name / load balancer -> instance (server-side)
```

Container platforms typically provide a stable DNS name per service.

## Partial failure

```js
const chain = (a, n) => (a ** n).toFixed(3);
console.log(chain(0.999, 10));   // -> 0.990
```

Ten required calls at 99.9% each give 99.0%. Use timeouts, fallbacks and asynchronous events.

## Migrating

Extract one capability behind an interface, route traffic gradually, move its data, remove the old code.

## Common mistakes

- - Splitting by technical layer.
- - Services too small to own anything.
- - No tracing.
- - Shared libraries that force joint upgrades.
- - Rewriting everything at once.

## Interview questions

**1. Would you start a new product with microservices?**
Usually not: a modular monolith is faster while boundaries are uncertain, and can be split along proven seams.

**2. How do you find boundaries?**
Business capabilities, data ownership, change patterns and team structure.

**3. How do services share data?**
Through APIs or events, with local copies where needed; not by sharing tables.

**4. How does a service find another?**
A stable name or registry with health-aware load balancing.

**5. What must exist before splitting?**
Automated deployment, monitoring, tracing, and ownership.
