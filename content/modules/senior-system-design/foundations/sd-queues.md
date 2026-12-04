# Message queues and pub/sub

## 5-minute revision card

**Key rules**

- Queue work the user need not wait for.
- Assume at-least-once delivery.
- Make consumers idempotent.
- Retry with backoff, then dead-letter.
- Watch queue depth and message age.

**3 gotchas**

- Acknowledging before the work is done.
- A poison message retried for ever.
- Expecting global ordering across partitions.

**3 interview one-liners**

- *Queue vs pub/sub?* One worker takes each message versus every subscriber gets it.
- *Why dead letters?* To set aside failures without blocking others.
- *Exactly once?* In practice, at-least-once delivery plus idempotent effects.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **restaurant ticket rail**. The waiter pins an order and leaves; cooks take tickets at their own pace. A ticket comes down only when the dish is served.

## Shapes

```text
queue:    producer -> [ m3 m2 m1 ] -> one of: worker A | worker B
pub/sub:  publisher -> topic -> every subscriber
log:      partition 0: 0 1 2 3 4   consumer group remembers an offset
          partition 1: 0 1 2
```

A log keeps messages for a time, so consumers can replay. Order is guaranteed **within** a partition: choose the partition key accordingly (for example order id).

## Life of a message

```text
deliver -> work -> ack            done
deliver -> crash (no ack)  ->     redelivered
deliver -> fails n times   ->     dead-letter queue
```

## Idempotent consumer

```js
const done = new Set();
let emails = 0;
function handle(msg) { if (done.has(msg.id)) return 'skip'; emails++; done.add(msg.id); return 'sent'; }
console.log(handle({ id: 1 }), handle({ id: 1 }), emails);   // -> sent skip 1
```

In production the record of processed ids lives in a database with a unique constraint.

## The outbox

Saving to the database and publishing are two systems. Write the event into an outbox table in the **same** transaction, and let a relay publish it.

## Backlog

If messages arrive faster than they are processed, the queue grows without end. Add consumers, make work cheaper, or reject at the front.

## Common mistakes

- - Using a queue where the caller needs the answer now.
- - Non-idempotent consumers.
- - No maximum retries.
- - Huge payloads instead of references.
- - No alert on message age.

## Interview questions

**1. Why introduce a queue?**
To absorb spikes, decouple services, retry safely and move slow work out of the request.

**2. How do you handle duplicates?**
Idempotent operations or a stored set of processed message ids.

**3. How preserve order?**
Route related messages to one partition and process it sequentially.

**4. What is the outbox pattern?**
Persist the event with the state change in one transaction and publish it afterwards, so neither can be lost alone.

**5. What do you monitor?**
Depth, age of the oldest message, processing rate, failures and dead letters.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const queue = ['a', 'b'];
let attempts = 0;
while (queue.length && attempts < 4) {
  const m = queue.shift();
  attempts++;
  if (m === 'a') queue.push(m);
}
console.log(attempts, queue.join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
4 a
```

The poison message keeps returning; only the attempt limit stops it. It belongs in a dead-letter queue.
