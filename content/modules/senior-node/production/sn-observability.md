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

## A request-id middleware

`AsyncLocalStorage` becomes useful in Express when a middleware starts a context for each request. Every log line written while handling that request, even after `await`, can then include its id:

```js
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

const als = new AsyncLocalStorage();
const SAFE_ID = /^[\w-]{1,64}$/;

export function requestId(req, res, next) {
  const incoming = req.get('x-request-id');          // set by a proxy or another service
  const id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
  req.id = id;
  res.set('x-request-id', id);                       // the user can quote it in a bug report
  als.run({ requestId: id }, next);                  // the rest of the request runs inside the context
}

export const log = (msg, fields = {}) =>
  console.log(JSON.stringify({ msg, ...fields, ...als.getStore() }));

app.use(requestId);   // first, so every later log line has the id
```

Two overlapping requests, each logging before and after an `await` (the second sent its own `x-request-id`):

```text
{"msg":"start","requestId":"da1c485b-05a7-4d1b-bfe0-98bb7974a42e"}
{"msg":"start","requestId":"from-gateway-7"}
{"msg":"after await","requestId":"da1c485b-05a7-4d1b-bfe0-98bb7974a42e"}
{"msg":"after await","requestId":"from-gateway-7"}
```

- Reusing an incoming id lets you follow one request across services. Validate it first: it is user input that ends up in your logs.
- `als.run({ requestId: id }, next)` is the `withContext(context, fn)` you build in the lab.

## pino does this for you

The lab's `createLogger` is a small version of **pino**, the usual production logger for Node. In a real project, use pino (and `pino-http` for Express) instead of your own:

```js
import pino from 'pino';
import pinoHttp from 'pino-http';

const logger = pino({ level: 'info', redact: ['req.headers.cookie', 'req.headers.authorization', '*.password'] });

app.use(pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers['x-request-id'];
    const id = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
}));

app.get('/api/notes', (req, res) => {
  req.log.info('listing notes');   // this line carries the request id
  res.json([]);
});
```

| Your lab | pino |
|---|---|
| one JSON line per event | same: `{"level":30,"time":...,"msg":"..."}` (30 means info) |
| level threshold | `level: 'info'` drops `debug` |
| redact keys anywhere | `redact` takes paths; `'*.password'` covers one level down. The value becomes `"[Redacted]"` |
| `withContext` | `logger.child({ requestId })`; pino-http gives every request a `req.log` with its id |
| (none) | pino-http writes one `request completed` line per request with status and `responseTime` |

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
