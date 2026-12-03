# The event loop and setTimeout

JavaScript runs on **one thread**: it can only do one thing at a time. Yet a page can wait for a network request,
a timer and a click all at once without freezing. The **event loop** is how.

## Mental model

Picture a **chef (the call stack)** who can cook only one dish at a time, and **kitchen helpers (the browser or Node APIs)**
who handle the waiting: timers, network requests, listening for clicks. When a helper is done, they don't interrupt the chef;
they put a ticket on a **rail (the queue)**. The **event loop** is the rule: *whenever the chef's hands are empty, take the next ticket.*
There are two rails: an **express rail (microtasks: promises)** that is always emptied completely first,
and a **normal rail (tasks: timers, events)**.

## The pieces

| Piece | What it is |
|---|---|
| **Call stack** | where JavaScript code actually runs, one function at a time |
| **Web APIs / Node APIs** | timers, `fetch`, DOM events, file system: run *outside* the JS thread |
| **Task queue** (macrotasks) | callbacks from `setTimeout`, `setInterval`, events, I/O |
| **Microtask queue** | promise callbacks (`.then`, `await` continuations), `queueMicrotask` |
| **Event loop** | when the stack is empty: run **all** microtasks, then **one** task, repeat |

## Walk through it

```js
console.log('1: start');

setTimeout(() => console.log('4: timeout'), 0);

Promise.resolve().then(() => console.log('3: promise'));

console.log('2: end');
```

Output: `1: start`, `2: end`, `3: promise`, `4: timeout`.

1. `console.log('1: start')` runs on the stack.
2. `setTimeout` hands the callback to the timer API. After 0ms it goes to the **task** queue.
3. `.then` puts its callback in the **microtask** queue (the promise is already resolved).
4. `console.log('2: end')` runs. The script ends; the stack is empty.
5. The event loop empties the **microtask** queue first: `3: promise`.
6. Then it takes **one task**: `4: timeout`.

## setTimeout's "trust issues"

`setTimeout(fn, 1000)` does **not** mean "run in exactly 1000ms". It means "**at least** 1000ms from now,
when the stack is free". If the main thread is busy, the callback waits:

```js
setTimeout(() => console.log('timer'), 0);
const end = Date.now() + 3000;
while (Date.now() < end) {}     // blocks the thread for 3 seconds
console.log('loop done');       // prints first; 'timer' only after 3 seconds
```

`setTimeout(fn, 0)` is a way to say "run this *after* the current code finishes". Browsers also clamp deeply nested timers to at least about 4ms.

## Why blocking is bad

While the stack is busy, **nothing else happens**: no clicks, no rendering, no other callbacks. A long loop freezes the
page (or makes a Node server stop answering every request). Keep work on the main thread short; long work belongs in
async APIs, Web Workers (this app runs your exercises in one), or smaller chunks.

## Node's event loop

Node has the same idea, with a few extra queues (timers, I/O polling, `setImmediate` checks) and
`process.nextTick`, which runs even before promise microtasks. For this course, "microtasks before tasks" is enough.

## Common mistakes

- **Expecting `setTimeout(fn, 0)` to run immediately.** It runs after the current code and all microtasks.
- **Expecting exact timing** from `setTimeout`/`setInterval`.
- **Blocking the main thread** with a long loop or heavy sync work and wondering why the UI froze.
- **Thinking async code runs in parallel threads.** The *waiting* happens elsewhere; your callbacks still run one at a time on one thread.
- **Forgetting that promise callbacks beat timers**, even a 0ms timer.

## Interview questions

**1. What is the event loop?**
The mechanism that, whenever the call stack is empty, runs all pending microtasks and then the next task from the task queue, repeating forever.

**2. What is the difference between the microtask queue and the task queue?**
Microtasks (promise callbacks, `queueMicrotask`) are all run before the next task; tasks (timers, events, I/O) run one per loop turn.

**3. Why does a 0ms `setTimeout` run after a resolved promise's `.then`?**
The `.then` callback is a microtask and the timer callback is a task; microtasks are drained first.

**4. Is JavaScript single-threaded? Then how does it do async work?**
Your JS code runs on one thread, but the browser or Node handles the waiting (timers, network) in the background and queues callbacks for the event loop.

**5. What happens if you run a long synchronous loop in the browser?**
The main thread is blocked: no rendering, no event handling and no timers until it finishes.

## Key points

- One call stack, one thing at a time.
- Waiting is done by the environment (Web/Node APIs), which queues callbacks.
- Event loop: when the stack is empty, run **all** microtasks, then **one** task.
- Promises (microtasks) run before timers (tasks).
- The `setTimeout` delay is a minimum, not a guarantee; never block the main thread.
