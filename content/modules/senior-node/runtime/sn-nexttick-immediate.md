# process.nextTick vs setImmediate

## 5-minute revision card

**Key rules**

- nextTick runs before the loop continues.
- setImmediate runs in the check phase.
- queueMicrotask is the portable microtask.
- Make callback APIs consistently asynchronous.
- Do not recurse with nextTick.

**3 gotchas**

- An event emitted in a constructor is missed by later listeners.
- In an ES module, top-level promise callbacks run before nextTick callbacks.
- Recursive nextTick starves I/O forever.

**3 interview one-liners**

- *Which runs sooner?* nextTick, despite the names.
- *Why defer an emit?* So the caller can attach listeners first.
- *Safe default for yielding?* setImmediate.

---

**Track:** Senior · **Level:** CORE.

## Mental model

`nextTick` is **cutting to the front of the queue**; `setImmediate` is **taking a ticket for the next round**.

## Queues

```text
current code
  -> nextTick queue (all)
  -> promise queue (all)
  -> ...event loop phases... -> check: setImmediate
```

## CommonJS order

```js
setImmediate(() => console.log('immediate'));
queueMicrotask(() => console.log('micro'));
process.nextTick(() => console.log('tick'));
// output:
//   tick
//   micro
//   immediate
```

## Always asynchronous

```js
function get(cache, key, cb) {
  if (cache.has(key)) return process.nextTick(cb, null, cache.get(key));
  setImmediate(cb, null, 'loaded');
}
get(new Map([['a', 'hit']]), 'a', (_, v) => console.log(v));
console.log('after call');
// output:
//   after call
//   hit
```

A function that is sometimes synchronous produces bugs that appear only on cache hits.

## Common mistakes

- - Emitting synchronously in constructors.
- - Mixing sync and async callbacks.
- - Using nextTick to "yield".
- - Depending on subtle ordering between modules.
- - Forgetting errors thrown in deferred callbacks cannot be caught outside.

## Interview questions

**1. Difference between nextTick and setImmediate?**
nextTick runs right after the current operation, before the loop proceeds; setImmediate runs in the check phase.

**2. When use nextTick?**
To let callers set up listeners or to keep an API consistently asynchronous.

**3. What is starvation?**
A queue refilling itself so the loop never reaches I/O.

**4. queueMicrotask versus nextTick?**
queueMicrotask uses the standard promise microtask queue and is portable.

**5. Can try/catch around a call catch errors in its nextTick callback?**
No, the callback runs on a later stack.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const { EventEmitter } = require('node:events');
class Job extends EventEmitter {
  constructor() { super(); this.emit('start'); process.nextTick(() => this.emit('ready')); }
}
const job = new Job();
job.on('start', () => console.log('start'));
job.on('ready', () => console.log('ready'));
console.log('constructed');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
constructed
ready
```

`start` was emitted before any listener existed. The deferred event arrives after listeners are attached.
