# Backpressure

## 5-minute revision card

**Key rules**

- Every buffer needs a limit.
- When full: slow the producer, drop or reject.
- Old queued work may be worthless.
- Measure queue age.
- Push the signal back to the source.

**3 gotchas**

- An in-memory queue that grows until the process dies.
- Autoscaling consumers onto a database that is the limit.
- Processing requests whose clients gave up.

**3 interview one-liners**

- *Backpressure?* A slow consumer telling the producer to slow down.
- *Load shedding?* Deliberately refusing some work.
- *Node streams?* write returns false; wait for drain.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **sink**: if water arrives faster than it drains, you turn down the tap, or the floor floods. A bigger basin only delays it.

## Unbounded growth

```text
in 1000/s  -> [#########################] -> out 800/s
              +200 every second, latency rising without limit
```

## Policies

| When full | Good for |
|---|---|
| block or pause producer | pipelines, file processing |
| reject new (429 or 503) | request APIs |
| drop oldest | live positions, telemetry |
| drop by priority | mixed importance |

## Node streams

```text
if (!writable.write(chunk)) await once(writable, 'drain')   // or use pipeline()
```

## Deadlines

```js
const queue = [{ id: 1, deadline: 50 }, { id: 2, deadline: 500 }];
const fresh = queue.filter((j) => j.deadline > 100);
console.log(fresh.map((j) => j.id).join());   // -> 2
```

## Common mistakes

- - "We will just add a queue".
- - No maximum size.
- - Retrying rejected work immediately.
- - Ignoring stream return values.
- - No priority for critical work.

## Interview questions

**1. What happens to a queue if arrival exceeds service rate?**
It grows without bound, and so does waiting time, until something fails.

**2. How apply backpressure in an API?**
Limit concurrency and queue length, and reject with a retry hint.

**3. Drop newest or oldest?**
Oldest when only fresh data matters; newest when order and fairness matter.

**4. How do Node streams handle it?**
write signals a full buffer; the producer waits for drain, which pipeline manages.

**5. What metric warns early?**
Age of the oldest queued item.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const buf = [];
const push = (x, max) => { if (buf.length === max) buf.shift(); buf.push(x); };
for (const x of [1, 2, 3, 4]) push(x, 2);
console.log(buf.join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3,4
```

Drop-oldest keeps only the freshest items.
