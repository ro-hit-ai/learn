# Job queues with BullMQ

## 5-minute revision card

**Key rules**

- Respond quickly and queue the slow part.
- Assume a job can run more than once.
- Retry with backoff and a limit.
- Keep payloads small: pass ids.
- Watch queue depth and failures.

**3 gotchas**

- Blocking the worker thread can make a job look stalled and run again.
- Completed jobs accumulate unless removal is configured.
- Concurrency in one worker does not help CPU-bound work.

**3 interview one-liners**

- *Delivery guarantee?* At least once in practice, so design for repeats.
- *Where is state?* In Redis.
- *Dead letters?* Jobs that exhausted retries, kept for inspection.

---

**Track:** Senior · **Level:** CORE. BullMQ needs Redis, so the BullMQ code here was **not run**. The lab builds the same ideas in plain Node and is fully tested.

## Mental model

A **kitchen ticket rail**: waiters pin tickets and return to guests; cooks take them in turn, and a spoiled dish goes back on the rail.

## Parts

```text
API --add job--> [ Redis: waiting | active | delayed | completed | failed ] --> Worker(s)
```

## Producer and worker

```js
// Not run here: needs Redis and the bullmq package
import { Queue, Worker } from 'bullmq';
const connection = { host: '127.0.0.1', port: 6379 };

const mail = new Queue('mail', { connection });
await mail.add('welcome', { userId: 'u1' }, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 1000 },
  removeOnComplete: 1000,
});

new Worker('mail', async (job) => sendWelcome(job.data.userId), { connection, concurrency: 5 });
```

## Backoff schedule

```js
const delays = Array.from({ length: 4 }, (_, i) => 1000 * 2 ** i);
console.log(delays.join());   // -> 1000,2000,4000,8000
```

## Idempotent handler

```js
const sent = new Set();
function send(id) { if (sent.has(id)) return 'skipped'; sent.add(id); return 'sent'; }
console.log(send('u1'), send('u1'));   // -> sent skipped
```

In production the record of what was done lives in the database with a unique constraint.

## Common mistakes

- - Sending email inside the request.
- - Non-idempotent charges in jobs.
- - Huge payloads in Redis.
- - No handling of permanently failed jobs.
- - Never testing worker shutdown.

## Interview questions

**1. Why use a queue?**
To respond fast, absorb spikes, retry failures and scale workers separately.

**2. How do you avoid duplicate effects?**
Idempotency keys or unique constraints checked inside the job.

**3. What if a worker dies mid-job?**
Its lock expires and the job is picked up again.

**4. How handle poison messages?**
Limit attempts, keep them failed, alert and replay after fixing.

**5. How schedule delayed or repeated work?**
Delayed jobs and job schedulers.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const waiting = ['a', 'b', 'c'];
const log = [];
async function worker(name) { let job; while ((job = waiting.shift())) { log.push(name + job); await null; } }
Promise.all([worker('1'), worker('2')]).then(() => console.log(log.join(' ')));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1a 2b 1c
```

Each worker takes the next job synchronously, then yields; they alternate as they become free.
