# Circuit breakers and bulkheads

## 5-minute revision card

**Key rules**

- Every remote call has a timeout.
- Retry only safe operations, with backoff and jitter.
- Open the breaker after repeated failure.
- Probe before closing.
- Give each dependency its own limited resources.

**3 gotchas**

- Retries at several layers multiplying load.
- A breaker shared by unrelated dependencies.
- A fallback that calls another failing service.

**3 interview one-liners**

- *Breaker states?* Closed, open, half-open.
- *Bulkhead?* A separate pool so one failure cannot use everything.
- *Retry storm?* Retries overwhelming a recovering service.

---

**Track:** Senior · **Level:** CORE.

## Mental model

An electrical **circuit breaker** cuts power before wires burn. A ship's **bulkheads** keep one leak from flooding every compartment.

## States

```text
CLOSED --failures >= threshold--> OPEN
OPEN   --after cool-down-------->  HALF-OPEN (one trial)
HALF-OPEN --success--> CLOSED      --failure--> OPEN
```

## Cascade

```text
payments slows -> checkout threads wait -> pool exhausted -> whole site down
bulkhead: payments gets 20 slots; the rest of the site keeps its own
```

## Retries multiply

```js
const attempts = (layers, tries) => tries ** layers;
console.log(attempts(3, 3));   // -> 27
```

Three layers each trying three times turn one request into twenty-seven.

## Timeouts

Choose from the dependency's real latency percentiles, and pass the remaining deadline downstream.

## Common mistakes

- - Default infinite timeouts.
- - Retrying validation errors.
- - No jitter.
- - Breakers with no monitoring.
- - Silent fallbacks that hide an outage.

## Interview questions

**1. What does a circuit breaker do?**
It fails fast after repeated errors, giving the dependency time to recover and protecting the caller's resources.

**2. When should you retry?**
For transient failures of idempotent operations, a limited number of times with exponential backoff and jitter.

**3. What is a bulkhead?**
Isolation of connections, threads or concurrency per dependency or tenant.

**4. How choose a timeout?**
Slightly above a high percentile of healthy latency, within the caller's overall deadline.

**5. What is load shedding?**
Rejecting low-priority work early so important work succeeds.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let failures = 0, state = 'closed';
for (const ok of [false, false, true, false, false, false]) {
  failures = ok ? 0 : failures + 1;
  if (failures >= 3) state = 'open';
}
console.log(state, failures);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
open 3
```

The success reset the count; three consecutive failures afterwards opened it.
