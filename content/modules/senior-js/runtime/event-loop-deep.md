# Event loop: microtasks and macrotasks

## 5-minute revision card

**Key rules**

- Run the current task to completion.
- Then drain all microtasks, including ones they add.
- Then (in browsers) maybe render, then take the next task.
- Code before the first `await` runs synchronously.
- In Node, `process.nextTick` runs before promise microtasks.

**3 gotchas**

- A microtask that re-queues itself starves timers and rendering.
- `async` does not move work off the thread.
- Timer delays are minimums.

**3 interview one-liners**

- *Microtask vs task?* Microtasks run as soon as the stack empties, all of them; tasks run one per turn.
- *What does await do?* Splits the function; the rest resumes in a microtask.
- *Where does rendering happen?* Between tasks, after microtasks.

---

**Track:** Senior · **Level:** CORE. The favourite "what is printed?" interview topic, and the root of many UI freezes.

## Mental model

A single clerk with an **inbox** (tasks) and a **sticky-note pad** (microtasks). After finishing any job the clerk clears **every** sticky note, even ones written while clearing, and only then picks the next letter from the inbox.

## One turn

```text
take one task -> run it -> drain microtasks -> [browser: render] -> repeat
```

## await is a split

```js
async function run() {
  console.log('B');
  await null;
  console.log('D');
}
console.log('A');
run();
console.log('C');
// output:
//   A
//   B
//   C
//   D
```

## Interleaving two chains

Each `then` schedules the next step only when the previous one finishes, so independent chains alternate.

```js
Promise.resolve().then(() => console.log('a1')).then(() => console.log('a2'));
Promise.resolve().then(() => console.log('b1')).then(() => console.log('b2'));
// output:
//   a1
//   b1
//   a2
//   b2
```

## Between timers

```js
setTimeout(() => {
  console.log('t1');
  queueMicrotask(() => console.log('micro'));
}, 0);
setTimeout(() => console.log('t2'), 0);
// output:
//   t1
//   micro
//   t2
```

## Node differences

Node cycles through phases (timers, pending, poll, check, close). Between callbacks it drains `nextTick` then promise microtasks. In the main module the order of `setTimeout(0)` and `setImmediate` is not guaranteed; inside an I/O callback `setImmediate` comes first.

## Not blocking

Split long work with `setTimeout` or `scheduler.yield` where available (microtasks do **not** let rendering happen), or move it to a worker.

## Common mistakes

- - Using promises to "yield" to rendering.
- - Assuming `forEach(async ...)` waits.
- - Relying on `setTimeout(0)` vs `setImmediate` order at top level.
- - Believing timers are precise.
- - Long synchronous JSON or crypto work on the main thread.

## Interview questions

**1. Describe the event loop.**
It repeatedly takes a task, runs it fully, drains the microtask queue, lets a browser render if due, then continues. Node organises tasks into phases but drains microtasks between callbacks.

**2. Why can a recursive promise chain freeze a page?**
Microtasks are drained before anything else, so the loop never reaches rendering or input tasks.

**3. What is printed around await?**
Everything up to the first await runs synchronously in the caller's stack; the remainder resumes as a microtask after the current synchronous code.

**4. nextTick versus a resolved promise in Node?**
nextTick callbacks run first when scheduled from synchronous CommonJS code; both run before the loop moves on.

**5. How do you keep the UI responsive during heavy work?**
Chunk it and yield with a task, or use a Web Worker; in Node use worker threads for CPU work.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
setTimeout(() => console.log('timeout'), 0);
(async () => {
  console.log('1');
  await new Promise((resolve) => {
    console.log('2');
    resolve();
  });
  console.log('3');
})();
console.log('4');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
2
4
3
timeout
```

The promise executor is synchronous. `await` suspends, the script logs 4, the continuation runs as a microtask, and the timer comes last.
