# Consistency models

## 5-minute revision card

**Key rules**

- Linearizable: behaves like one up-to-date copy.
- Eventual: replicas converge if writes stop.
- Read-your-writes protects a user's own view.
- Monotonic reads stop time moving backwards.
- Concurrent writes need a merge rule.

**3 gotchas**

- A user saves, refreshes and sees old data from a replica.
- Last write wins silently discards an update.
- Server clocks disagree.

**3 interview one-liners**

- *Causal consistency?* Effects are never seen before their causes.
- *Fix read-your-writes?* Read from the primary, or from a replica caught up to your version.
- *Optimistic concurrency?* Write only if the version is unchanged.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Replicas are **copies of a noticeboard** in different rooms. A messenger updates them one by one. The models describe what a reader walking between rooms is allowed to see.

## Strength ladder

```text
strongest  linearizable      one copy, real-time order
           sequential        one order for all, not necessarily real time
           causal            cause before effect
           session promises  read-your-writes, monotonic reads
weakest    eventual          converges eventually
```

## Replica lag

```text
t0  write name="Asha"  -> primary   (version 7)
t1  read               -> replica A (version 7)  new
t2  read               -> replica B (version 6)  old!  time went backwards
```

Fixes: pin a session to one replica, send the last seen version and wait or redirect, or read recent writers from the primary.

```js
function pick(replicas, minVersion) {
  return replicas.find((r) => r.version >= minVersion)?.name ?? 'primary';
}
const reps = [{ name: 'B', version: 6 }, { name: 'A', version: 7 }];
console.log(pick(reps, 7));   // -> A
console.log(pick(reps, 8));   // -> primary
```

## Concurrent writes

Two people edit the same record. Options: reject the second (version check), merge fields, keep both and ask, or use data types designed to merge (CRDTs).

```js
function update(doc, expected, change) {
  if (doc.version !== expected) return { ok: false };
  return { ok: true, doc: { ...doc, ...change, version: expected + 1 } };
}
console.log(update({ version: 3 }, 2, {}).ok);   // -> false
```

## Common mistakes

- - Saying "eventual" without a time bound or user impact.
- - Ordering events by wall-clock time across machines.
- - Reading your own write from any replica.
- - Read-modify-write with no version check.
- - Assuming transactions on one node cover several services.

## Interview questions

**1. What is eventual consistency?**
If no new writes arrive, all replicas eventually hold the same value; before that reads may differ.

**2. How would you give read-your-writes?**
Route that user's reads to the primary for a short window, or carry a version token and read from a replica that has reached it.

**3. Linearizable versus serializable?**
Linearizability is about single objects respecting real time; serializability is about transactions behaving as if run one at a time in some order.

**4. How detect conflicting updates?**
Version numbers or vector clocks compared on write.

**5. What are CRDTs?**
Data structures whose concurrent updates merge deterministically without coordination.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let doc = { count: 0 };
const a = doc.count;
const b = doc.count;
doc.count = a + 1;
doc.count = b + 1;
console.log(doc.count);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
```

Both writers read 0 before either wrote: a lost update. An atomic increment or a version check prevents it.
