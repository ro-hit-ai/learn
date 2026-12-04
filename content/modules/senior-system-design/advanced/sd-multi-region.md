# Multi-region design

## 5-minute revision card

**Key rules**

- Decide the goal: latency, resilience or law.
- Set recovery point and time objectives.
- Cross-region synchronous writes cost latency.
- Give each record a home region when you can.
- Rehearse failover.

**3 gotchas**

- Hidden single-region dependencies.
- Failover into a region without enough capacity.
- Two regions writing the same record.

**3 interview one-liners**

- *RPO?* How much data may be lost.
- *RTO?* How long until service returns.
- *Home region?* The one region allowed to write a given record.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

**Two fully stocked warehouses** in different countries. Keeping their ledgers identical instantly is slow, because the messenger must cross an ocean for every entry.

## Options

```text
backup/restore -> pilot light -> warm standby -> active-active
cheaper, slower recovery  ------------------>  costlier, faster
```

## Distance

```js
const ms = (km) => (2 * km) / 200;   // round trip, ~200 km per ms in fibre
console.log(ms(1000), ms(12000));   // -> 10 120
```

A synchronous write confirmed 12,000 km away adds at least about 120 ms.

## Home regions

```text
user A (home: ap-south) writes -> ap-south -> async copy -> eu
user B (home: eu)       writes -> eu       -> async copy -> ap-south
```

## Failover

Detect, decide (often with a human), fence the old region, promote, redirect traffic, and plan the way back.

## Common mistakes

- - Adding regions before one is reliable.
- - No data residency analysis.
- - Automatic failover on a flaky signal.
- - Untested restore.
- - Forgetting queues, caches and secrets.

## Interview questions

**1. Why go multi-region?**
Lower latency to distant users, surviving a regional outage, or legal requirements.

**2. Active-active data: how avoid conflicts?**
Home regions per record, single-writer partitions, or mergeable data types.

**3. What drives the choice of strategy?**
Recovery objectives against cost and complexity.

**4. What breaks on failover?**
Capacity, warm caches, in-flight writes and dependencies pinned to the failed region.

**5. How do users get routed?**
DNS or anycast based routing with health checks.
