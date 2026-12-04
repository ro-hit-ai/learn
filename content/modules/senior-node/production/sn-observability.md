# Logging and observability

## 5-minute revision card

**Key rules**

- Log structured JSON.
- Give every request an id.
- Never log secrets or tokens.
- Use levels deliberately.
- Alert on symptoms users feel.

**3 gotchas**

- Logging whole request bodies leaks passwords.
- High-cardinality metric labels explode storage.
- Averages hide slow tails.

**3 interview one-liners**

- *Three signals?* Logs, metrics and traces.
- *Golden signals?* Latency, traffic, errors and saturation.
- *AsyncLocalStorage?* Context that follows asynchronous calls.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **flight recorder**: instruments (metrics) show something is wrong, the voice log (logs) says what happened, and the flight path (trace) shows where.

## Signals

```text
request --> [id] --> logs    (events)
                 --> metrics (counts, durations)
                 --> trace   (spans across services)
```

## Context without passing arguments

```js
const { AsyncLocalStorage } = require('node:async_hooks');
const store = new AsyncLocalStorage();
async function work() { await new Promise((r) => setTimeout(r, 5)); console.log('request', store.getStore().id); }
store.run({ id: 'a' }, work);
store.run({ id: 'b' }, work);
// output:
//   request a
//   request b
```

## Percentiles

```js
const times = [10, 11, 12, 13, 900];
const p = (q) => times[Math.ceil(q * times.length) - 1];
console.log(p(0.5), p(0.99), times.reduce((a, b) => a + b) / 5);   // -> 12 900 189.2
```

## Common mistakes

- - console.log strings with no context.
- - Logging secrets.
- - Everything at error level.
- - Alerts nobody acts on.
- - No request correlation across services.

## Interview questions

**1. What makes logs useful?**
Structure, consistent fields, correlation ids, sensible levels and no sensitive data.

**2. Logs versus metrics versus traces?**
Discrete events, aggregated numbers over time and the path of one request across components.

**3. Why percentiles?**
They show the experience of the slowest users that averages hide.

**4. What is a health versus readiness check?**
Liveness says restart me or not; readiness says send traffic or not.

**5. How follow a request across services?**
Propagate a trace context header and record spans.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const log = { password: 'x', user: 'a', nested: { token: 't' } };
const safe = JSON.stringify(log, (k, v) => (['password', 'token'].includes(k) ? '[redacted]' : v));
console.log(safe);
console.log(log.password);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
{"password":"[redacted]","user":"a","nested":{"token":"[redacted]"}}
x
```

The replacer is applied at every depth and changes only the output, not the object.
