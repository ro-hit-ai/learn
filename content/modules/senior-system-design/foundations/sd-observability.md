# Observability

## 5-minute revision card

**Key rules**

- Structured logs with a request id.
- Watch latency, traffic, errors and saturation.
- Alert on what users feel.
- Traces show where time went.
- Never log secrets.

**3 gotchas**

- Metric labels with unbounded values such as user ids.
- Alerts nobody acts on.
- Logs that cannot be joined across services.

**3 interview one-liners**

- *Metric vs log?* Cheap aggregate numbers versus detailed events.
- *Trace?* The timed path of one request through components.
- *Cardinality?* The number of distinct label combinations.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A car: the **dashboard** (metrics) says something is wrong, the **trip recorder** (trace) shows where, and the **mechanic's notes** (logs) say why.

## Three signals

```text
trace 7f3a
|-- gateway            120ms
    |-- orders         110ms
        |-- db query    95ms   <- the cost
        |-- cache        2ms
```

## Structured logging

```js
const log = (fields) => JSON.stringify(fields);
console.log(log({ level: 'error', reqId: '7f3a', msg: 'payment failed', ms: 95 }));
// output:
//   {"level":"error","reqId":"7f3a","msg":"payment failed","ms":95}
```

Fields can be searched and aggregated; sentences cannot.

## Alerting

Page a human for user-visible symptoms (error rate, latency against the objective). Send causes such as high CPU to dashboards or tickets. Burn-rate alerts fire when the error budget is being spent too quickly.

## Percentiles do not average

The p99 of the system is not the average of each server's p99. Aggregate histograms instead.

## Common mistakes

- - Only checking that the server is up.
- - Debug logging of whole request bodies.
- - No dashboards before an incident.
- - Alerting on every spike.
- - No ownership of alerts.

## Interview questions

**1. What are the golden signals?**
Latency, traffic, errors and saturation.

**2. How do you debug a slow request across services?**
Follow its trace by id, find the longest span, then read the logs for that component.

**3. Why are high-cardinality labels a problem for metrics?**
Each combination is a separate series, so storage and query cost explode.

**4. What makes a good alert?**
Actionable, tied to user impact, with a runbook and an owner.

**5. What should never be logged?**
Passwords, tokens, card data and unnecessary personal information.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const p99a = 100, p99b = 900;
console.log((p99a + p99b) / 2);
console.log(Math.max(p99a, p99b));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
500
900
```

Neither number is the true combined p99: percentiles cannot be averaged. You need the underlying distribution.
