# Availability

## 5-minute revision card

**Key rules**

- Components in series multiply, so availability falls.
- Redundancy in parallel helps only if failures are independent.
- Detect failure and fail over automatically.
- Set a target users actually need.
- Test the failover.

**3 gotchas**

- Two copies in one data centre fail together.
- An untested backup is a hope, not a plan.
- Health checks that only prove the process is running.

**3 interview one-liners**

- *SLI, SLO, SLA?* Measurement, internal target, external promise.
- *Error budget?* The unreliability the SLO allows you to spend.
- *Active-passive vs active-active?* Standby takes over versus all serve traffic.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **chain** is as available as all its links together; **two separate bridges** over a river stay usable if either stands, unless one flood takes both.

## Nines

```js
const downtimeMinutesPerYear = (a) => Math.round((1 - a) * 365 * 24 * 60);
console.log(downtimeMinutesPerYear(0.99));     // -> 5256
console.log(downtimeMinutesPerYear(0.999));    // -> 526
console.log(downtimeMinutesPerYear(0.9999));   // -> 53
```

## Series and parallel

```text
series:    LB -> app -> db          0.999 x 0.999 x 0.999
parallel:       +-> app A -+
           LB --+          +--> ok if either works
                +-> app B -+        1 - (0.01 x 0.01)
```

```js
const series = (...a) => a.reduce((x, y) => x * y, 1);
const parallel = (...a) => 1 - a.reduce((x, y) => x * (1 - y), 1);
console.log(series(0.999, 0.999, 0.999).toFixed(4));   // -> 0.9970
console.log(parallel(0.99, 0.99).toFixed(4));          // -> 0.9999
```

The parallel formula assumes **independent** failures. A bad deploy, an expired certificate or a region outage breaks that assumption.

## Failover

| Style | Idea | Cost |
|---|---|---|
| active-passive | standby promoted on failure | idle capacity, switch time |
| active-active | all serve traffic | conflict handling, spare headroom |

## SLOs and error budgets

"99.9% of requests succeed within 300 ms over 30 days." The remaining 0.1% is a budget: while it lasts, ship features; when it is spent, work on reliability.

## Graceful degradation

If recommendations fail, show the page without them. Decide in advance which features are optional.

## Common mistakes

- - Chasing more nines than users can notice.
- - Forgetting dependencies when quoting a target.
- - Manual failover with no runbook.
- - Health checks that ignore the database.
- - Never rehearsing recovery.

## Interview questions

**1. How do you improve availability?**
Remove single points of failure with redundancy in independent failure zones, detect failures with health checks, fail over automatically, deploy safely and degrade gracefully.

**2. Your service has three dependencies at 99.9% each. What can you promise?**
Less than 99.9%: serial availability is about 99.7% unless you cache, retry or make dependencies optional.

**3. What is a single point of failure?**
Any component whose failure alone stops the system, including DNS, a primary database or one person's knowledge.

**4. RPO and RTO?**
Recovery point is how much data you may lose; recovery time is how long restoration may take.

**5. Why use error budgets?**
They turn reliability against speed into a measurable shared decision.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const series = (a, b) => a * b;
console.log(series(0.9, 0.9).toFixed(2));
console.log((1 - 0.1 * 0.1).toFixed(2));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.81
0.99
```

The same two 90% parts give 81% in a chain and 99% when either one is enough.
