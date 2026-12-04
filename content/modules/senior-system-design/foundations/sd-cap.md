# CAP and PACELC

## 5-minute revision card

**Key rules**

- CAP applies during a network partition.
- Then each operation chooses to refuse or to risk stale or conflicting data.
- Partitions cannot be opted out of.
- PACELC: otherwise, trade latency against consistency.
- Choose per operation, not per company slogan.

**3 gotchas**

- "Pick any two" is misleading.
- CAP consistency is linearisability, not ACID consistency.
- One database can behave differently with different settings.

**3 interview one-liners**

- *What does P mean?* The system must handle lost messages between nodes.
- *CP behaviour?* Some requests are rejected to avoid wrong answers.
- *AP behaviour?* Every working node answers, possibly with stale data.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Two **branch offices** whose phone line is cut. A customer asks to withdraw money. Either the branch refuses until the line returns (consistent), or it pays out and reconciles later (available).

## The partition

```text
 client A                      client B
    |                             |
 [node 1] ----X  broken link X---- [node 2]
 write x=2                       read x ?
 choose: B gets an error (C)  or  B gets old x=1 (A)
```

## PACELC

**If P**artition: **A** or **C**. **E**lse: **L**atency or **C**onsistency. The second half matters every day: waiting for replicas to confirm makes writes slower and reads fresher.

```text
write -> primary -> replica
         ack now      = low latency, may read stale
         ack after    = slower, fresher
```

## Quorums

With `N` replicas, writing to `W` and reading from `R`, the sets overlap when `R + W > N`.

```js
const overlaps = (n, w, r) => r + w > n;
console.log(overlaps(3, 2, 2));   // -> true
console.log(overlaps(3, 1, 1));   // -> false
```

Overlap helps a read see the latest acknowledged write, but concurrent writes and failed partial writes still need rules.

## Per operation

| Operation | Usual leaning | Why |
|---|---|---|
| bank transfer | consistency | wrong balances are unacceptable |
| like counter | availability | slightly stale is fine |
| username claim | consistency | uniqueness |
| shopping cart add | availability | merge later |

## Common mistakes

- - Saying a system is simply "CP" or "AP".
- - Thinking a single node avoids the question usefully.
- - Ignoring the latency half.
- - Applying one choice to every feature.
- - Assuming quorums solve conflicting writes.

## Interview questions

**1. Explain CAP.**
When a partition separates replicas, a system cannot both answer every request and keep a single up-to-date view, so each operation must give up availability or linearisability.

**2. What does PACELC add?**
Without a partition you still trade latency for consistency, because stronger guarantees need coordination.

**3. Where would you accept stale reads?**
Feeds, counters, recommendations and other places where a short delay does not cause wrong actions.

**4. What does R plus W greater than N buy?**
Read and write sets share at least one replica, so a read can observe the latest successful write.

**5. How do AP systems resolve conflicts?**
Version vectors, last-write-wins with its risk of loss, application merges or conflict-free data types.
