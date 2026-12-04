# Event loop phases

## 5-minute revision card

**Key rules**

- One thread runs your JavaScript.
- Each phase has its own queue.
- nextTick and promise queues drain between callbacks.
- Synchronous work blocks everything.
- Inside an I/O callback, setImmediate runs before a zero timer.

**3 gotchas**

- setTimeout 0 versus setImmediate from the main script has no guaranteed order.
- Synchronous fs, crypto or JSON on large data stalls all requests.
- A promise chain does not give I/O a turn.

**3 interview one-liners**

- *Phases?* Timers, pending, idle, poll, check, close.
- *Where does setImmediate run?* The check phase.
- *What waits for I/O?* The poll phase.

---

**Track:** Senior · **Level:** CORE. Run every snippet yourself with `node file.cjs`.

## Mental model

A **night guard on a fixed round**: timers desk, I/O desk, immediates desk, closing desk. Between any two notes, urgent sticky notes (microtasks) are cleared first. If one note takes an hour, every desk waits.

## The round

```text
   +-> timers          setTimeout, setInterval
   |   pending         some deferred system callbacks
   |   idle, prepare   internal
   |   poll            wait for and run I/O callbacks
   |   check           setImmediate
   +-- close           'close' events

between callbacks:  process.nextTick queue, then promise queue
```

## Inside I/O

```js
const fs = require('node:fs');
fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
});
// output:
//   immediate
//   timeout
```

Poll is followed by check, so the immediate comes first.

## Blocking

```js
const start = Date.now();
setTimeout(() => console.log(Date.now() - start >= 50), 1);
while (Date.now() - start < 50) {}
// output:
//   true
```

## Yielding

`await new Promise((r) => setImmediate(r))` lets timers and I/O run. `await Promise.resolve()` does not.

## Threads behind the curtain

File system calls, DNS lookup and some crypto use libuv's thread pool. Network sockets use the operating system's readiness notifications.

## Common mistakes

- - Believing async functions run in parallel with your code.
- - Heavy loops in request handlers.
- - Using *Sync functions in a server.
- - Relying on timer precision.
- - Recursive microtasks that starve I/O.

## Interview questions

**1. Is Node single threaded?**
Your JavaScript runs on one thread per instance, while libuv uses a pool and the OS for I/O, and worker threads can run more JavaScript.

**2. Order of the phases?**
Timers, pending callbacks, idle and prepare, poll, check and close.

**3. setImmediate versus setTimeout 0?**
From I/O callbacks immediate runs first; from the main script the order is not guaranteed.

**4. How detect blocking?**
Measure event loop delay with perf_hooks monitorEventLoopDelay and profile the CPU.

**5. How handle CPU-heavy work?**
Worker threads, separate processes or a job queue, or chunking if modest.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => console.log('C'));
process.nextTick(() => console.log('D'));
console.log('E');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
A
E
D
C
B
```

Synchronous code first, then the nextTick queue, then promise callbacks, then the timers phase.
