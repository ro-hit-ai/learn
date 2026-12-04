# Design: job scheduler

## 5-minute revision card

**Key rules**

- Claim a job atomically with a lease.
- Assume a job may run more than once.
- Heartbeat long jobs.
- Retry with backoff and a limit.
- Store times in UTC.

**3 gotchas**

- Two schedulers firing the same cron job.
- A crashed worker leaving a job "running" for ever.
- Daylight saving time skipping or repeating local times.

**3 interview one-liners**

- *Lease?* A claim that expires unless renewed.
- *Index needed?* Status and run time.
- *Exactly once?* At-least-once plus idempotent jobs.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **board of task cards** with times on them. A worker takes a due card and pins their name with a timer. If the timer runs out and the card is not done, someone else may take it.

## Requirements

Schedule once or repeatedly, run near the time, retry, show status, never silently lose a job.

## Estimates

```js
console.log(Math.round(50_000_000 / 86400));   // -> 579
```

## Architecture

```text
API -> job store (status, runAt, attempts, leaseUntil)
scheduler(s): claim due jobs -> dispatch queue -> workers -> result
reaper: expired leases -> back to pending
```

## Claim

```text
find one where status=pending and runAt<=now
set status=running, leaseUntil=now+L, owner=W      (one atomic operation)
```

## Repeating jobs

After success (or at claim time) compute the next run. Decide what to do with missed runs: run once, run all or skip.

## Scale

Partition jobs by id across schedulers, or elect a leader for cron expansion.

## Common mistakes

- - Polling the whole table.
- - No lease.
- - Unlimited retries.
- - Non-idempotent jobs.
- - No alert for lateness.

## Interview questions

**1. How ensure a job is not run by two workers?**
Atomic claim with a lease, plus idempotent effects for the case where a lease expires while the worker still lives.

**2. A worker dies mid-job: what happens?**
The lease expires and the job is requeued, counting an attempt.

**3. How handle millions of delayed jobs?**
Index by run time, partition, and move near-term jobs into a fast queue.

**4. What about missed schedules after downtime?**
Apply an explicit catch-up policy per job.

**5. What do you monitor?**
Lateness, failures, retries, queue depth and stuck jobs.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const jobs = [{ id: 'a', at: 30 }, { id: 'b', at: 10 }, { id: 'c', at: 20 }];
console.log(jobs.filter((j) => j.at <= 20).sort((x, y) => x.at - y.at).map((j) => j.id).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
b,c
```

Only due jobs are chosen, earliest first.
