# Concurrency limiter

## 5-minute revision card

**Key rules**

- Never run more than the limit.
- Queue the rest in order.
- Release the slot in `finally`.
- Each caller gets its own result or error.

**3 gotchas**

- Forgetting to release on failure deadlocks the queue.
- Synchronous throws must also release.
- A task that waits for another queued task can deadlock.

**3 interview one-liners**

- *Core data?* A running count and a FIFO queue.
- *Where release?* finally.
- *Real-world use?* API rate limits and database pools.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **car park with n spaces**. Cars wait at the barrier in order; one enters only when one leaves, even if the leaving car broke down.

## Skeleton

```js
let active = 0;
const queue = [];
function next() {
  if (active >= 2 || !queue.length) return;
  active++;
  const { task, done } = queue.shift();
  Promise.resolve().then(task).finally(() => { active--; next(); }).then(done);
}
const run = (task) => new Promise((done) => { queue.push({ task, done }); next(); });
const wait = (ms, v) => () => new Promise((r) => setTimeout(() => r(v), ms));
[30, 10, 5].forEach((ms) => run(wait(ms, ms)).then((v) => console.log(v)));
// output:
//   10
//   5
//   30
```

The third task starts only when the 10ms task frees a slot.

## Common mistakes

- - Releasing only on success.
- - Using a stack and starving early tasks.
- - Starting tasks before checking the limit.
- - Swallowing errors.
- - No way to see queue length.

## Interview questions

**1. Implement a concurrency limiter.**
Keep an active count and a queue; each submission returns a promise; start tasks while below the limit and on completion decrement and start the next.

**2. How does this relate to a connection pool?**
A pool is a limiter over reusable resources that are handed out and returned.

**3. How would you add priorities?**
Use a priority queue instead of FIFO.

**4. How prevent unbounded queues?**
Reject or apply backpressure when the queue passes a size.

**5. Limiter vs rate limiter?**
A concurrency limiter caps simultaneous work; a rate limiter caps starts per time period.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let active = 0, peak = 0;
async function job() {
  peak = Math.max(peak, ++active);
  await null;
  active--;
}
Promise.all([job(), job(), job()]).then(() => console.log(peak, active));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 0
```

Each async function runs up to its await before the next starts, so all three are active at once without a limiter.
