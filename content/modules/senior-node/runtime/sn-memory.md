# Memory leaks and profiling

## 5-minute revision card

**Key rules**

- Memory is freed only when nothing reachable refers to it.
- Every cache needs a bound.
- Remove what you add: listeners and timers.
- Compare snapshots over time.
- Measure before guessing.

**3 gotchas**

- A global Map keyed by request id grows forever.
- Taking a heap snapshot pauses the process and needs extra memory.
- Rising RSS alone is not proof of a leak.

**3 interview one-liners**

- *heapUsed?* Memory occupied by JavaScript objects.
- *MaxListeners warning means?* Probably listeners are being added repeatedly.
- *Find the culprit?* Compare two snapshots and follow retainers.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **drawer you keep filling and never empty**. The garbage collector only throws away things nobody is holding.

## Usual leaks

```text
unbounded cache/map      -> add LRU or TTL
listeners added per call -> remove or use once
timers never cleared     -> clearInterval
closures keeping big data-> keep only what you need
```

## Reading figures

```js
const m = process.memoryUsage();
console.log(['rss', 'heapUsed', 'external'].every((k) => m[k] > 0));   // -> true
```

## Workflow

```text
1 confirm growth under steady load, after GC
2 snapshot A -> load -> snapshot B   (v8.writeHeapSnapshot or --inspect)
3 compare in DevTools, sort by retained size
4 follow retainers back to your code
```

CPU questions need a CPU profile: `node --cpu-prof app.js`.

## Weak references

```js
const meta = new WeakMap();
let req = { id: 1 };
meta.set(req, 'data');
console.log(meta.has(req));   // -> true
req = null;
```

The entry no longer keeps the object alive.

## Common mistakes

- - Raising the heap limit to hide a leak.
- - Caching without eviction.
- - Adding a listener inside a request handler.
- - Profiling with unrealistic load.
- - Keeping whole request objects in logs buffers.

## Interview questions

**1. How find a memory leak in production?**
Watch heap trend, reproduce under load, compare heap snapshots and trace retainers.

**2. Common causes?**
Unbounded collections, forgotten listeners and timers, and closures retaining large objects.

**3. What is external memory?**
Memory held outside the JavaScript heap, such as buffers.

**4. How bound a cache?**
A maximum size with least-recently-used eviction and a time to live.

**5. What does --max-old-space-size do?**
Sets the old generation heap limit; it does not fix leaks.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const { EventEmitter } = require('node:events');
const bus = new EventEmitter();
function handle() { bus.on('config', () => {}); }
handle(); handle(); handle();
console.log(bus.listenerCount('config'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
```

Each call adds another listener that is never removed: a classic per-request leak.
