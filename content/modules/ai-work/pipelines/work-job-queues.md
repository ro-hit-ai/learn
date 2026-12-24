# Job queues: work that takes longer than a request

## 5-minute revision card

**Key rules**

- Whatever takes longer than a few seconds doesn't belong in the web request. Write down the job, answer at once, and work later.
- A worker **borrows** a job for a limited time (a *lease*). If the worker dies, the job becomes free again.
- So every job may run **twice**. Plan for it from the beginning.
- Give up at some point: after a few attempts, a job goes on a list that a person looks at (*dead letter*).
- Watch the **age of the oldest job**, not only the number of jobs.

**3 gotchas**

- Deleting the job when it's picked up. If the worker crashes, it's gone.
- A lease of 30 seconds for work that takes 60. Then two workers do the same thing, always.
- One broken file that's tried again for ever, in front of all the others.

**3 interview one-liners**

- *Why a queue?* The user gets an answer at once, a crash loses nothing, and I decide how much runs at the same time.
- *Which one?* With a few thousand jobs a day, a table in the database I already have.
- *Exactly once?* You don't get that in general. At least once, plus jobs that may safely be repeated.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

## Mental model

A **dry cleaner's**. You hand in the coat, get a ticket and leave. Nobody has to stand at the counter for two days. In the back room, somebody takes the next coat from the rail and hangs a sign on the hook: "Eva has it, until four o'clock." If it's still not back after four, somebody else takes over, because Eva may have gone home ill. The coat with the strange stain, on which three people have failed, goes to the boss.

## Where you need this in AI apps

- Somebody uploads 200 pages: read, split, embed, store. That takes minutes.
- An agent works for ten minutes on a report.
- Every night, all changed documents go into the index again.
- The provider says "too many requests". The jobs wait, and the user doesn't see an error.

The web request then only does this: check the input, write the job, return `202 Accepted` with a job number. The page asks for the state, or gets a message.

## The life of a job

```text
            claim (lease until 12:05)             finish
 waiting ───────────────────────────> running ───────────> done
    ^                                    │
    │  fail, or the lease has run out    │
    └────────────────────────────────────┤
                                         └── too many attempts ──> dead (a person looks at it)
```

## Worked example: a queue in one table

A small one with SQLite, so that you can see every step. `now` is a parameter, so the tests don't have to wait.

```python
import sqlite3


class Queue:
    def __init__(self, lease=60, max_attempts=3):
        self.lease, self.max_attempts = lease, max_attempts
        self.db = sqlite3.connect(":memory:", isolation_level=None)
        self.db.execute("""CREATE TABLE jobs (id INTEGER PRIMARY KEY, task TEXT, state TEXT DEFAULT 'waiting',
                           attempts INTEGER DEFAULT 0, free_at REAL DEFAULT 0)""")

    def add(self, task):
        return self.db.execute("INSERT INTO jobs (task) VALUES (?)", (task,)).lastrowid

    def claim(self, now):
        """The next free job as (id, task, attempt), or None. One statement, so two workers can't get the same one."""
        self.db.execute("UPDATE jobs SET state = 'dead' WHERE state = 'running' AND free_at <= ? AND attempts >= ?",
                        (now, self.max_attempts))
        return self.db.execute("""
            UPDATE jobs SET state = 'running', attempts = attempts + 1, free_at = ?
            WHERE id = (SELECT id FROM jobs WHERE state IN ('waiting', 'running') AND free_at <= ? ORDER BY id LIMIT 1)
            RETURNING id, task, attempts""", (now + self.lease, now)).fetchone()

    def finish(self, job_id, attempt):
        """True if this attempt still owned the job. False: it was too slow, and somebody else has it."""
        return self.db.execute("UPDATE jobs SET state = 'done' WHERE id = ? AND attempts = ? AND state = 'running'",
                               (job_id, attempt)).rowcount == 1


q = Queue(lease=60)
q.add("index manual.pdf")
print(q.claim(now=0))                 # worker A takes it, and crashes
print(q.claim(now=30))                # too early: A might still be working
print(q.claim(now=61))                # worker B gets it
print(q.finish(1, attempt=1), q.finish(1, attempt=2))
```

```text
(1, 'index manual.pdf', 1)
None
(1, 'index manual.pdf', 2)
False True
```

- **`free_at` is the sign on the hook.** Nobody has to notice that A has crashed. Time does it.
- **`UPDATE ... RETURNING` is one statement.** With "first SELECT, then UPDATE", two workers could pick the same job in between.
- **`attempt` is a receipt.** If A wakes up later and reports "done", that no longer counts.

**In Postgres** the same idea is `SELECT ... FOR UPDATE SKIP LOCKED`: each worker takes the next row that nobody has locked. Ready-made queues do the same: in Amazon SQS the lease is called *visibility timeout*. (Not run in this course's checks: Postgres and SQS.)

## How long should the lease be?

Longer than the slowest normal job, for example three times the usual duration. Too short means double work, too long means that a crashed job waits for ages. For very long jobs, the worker extends the lease while it works, or you split the job: one job per document and not one per upload.

## What to watch

| Number | Tells you |
|---|---|
| age of the oldest waiting job | do users wait? |
| jobs added and finished per minute | are we falling behind? |
| dead jobs | is something broken? |
| attempts per job | is a provider having problems? |

Many jobs can be fine if they're quick. A single job that has been waiting for two hours isn't.

## Common mistakes

- Starting work with a background thread in the web server. At the next deploy it's gone, without a trace.
- Putting the whole document into the job. Put its number in there, and read the current version when you start.
- Twenty workers against a provider that allows five requests at a time.
- Nobody reads the list of dead jobs.

## Interview questions

**1. A user uploads a large PDF. What happens?**
The file is stored, a job is written, and the user sees "being processed" at once. A worker reads, splits and embeds it, in small steps that may be repeated. At the end the state changes. If it fails three times, the user hears it, and so do I.

**2. Why not a special queue system from the start?**
It's another system to run and to watch. A table is saved together with my other data, so "document stored" and "job written" happen together or not at all. If the load grows, I change it.

**3. A worker crashes in the middle. What now?**
The lease runs out and another worker begins again. Steps that are already done are recognised and skipped, or they give the same result.

**4. How many workers do you need?**
Jobs per minute times minutes per job, plus some reserve. For AI jobs the limit is usually the provider's, and more workers don't help.

**5. How do you make important jobs go first?**
A second queue for urgent things, with its own workers. With only a priority number, the unimportant ones may never get their turn.

## Predict the output

```python
import math

jobs_per_minute, seconds_per_job = 40, 9
print(jobs_per_minute * seconds_per_job / 60)
print(math.ceil(jobs_per_minute * seconds_per_job / 60))
waiting = 300
print(waiting * seconds_per_job / 10 / 60)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
6.0
6
4.5
```

On average, six workers are busy all the time, so six would be just enough and would never catch up. The last line: ten workers need 4.5 minutes for 300 waiting jobs, if nothing new arrives.
