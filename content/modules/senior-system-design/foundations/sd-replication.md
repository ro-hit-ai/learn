# Database replication

## 5-minute revision card

**Key rules**

- One primary takes writes in the common setup.
- Replicas add read capacity and standby, not write capacity.
- Asynchronous copies can lose recent writes on failover.
- Elections need a majority.
- Replication is not backup.

**3 gotchas**

- A mistaken delete replicates instantly.
- Two primaries accepting writes after a bad failover.
- Reporting queries that lag the replica far behind.

**3 interview one-liners**

- *Sync vs async?* Wait for the copy versus acknowledge immediately.
- *Why odd member counts?* To form a clear majority.
- *Fencing?* Preventing the old primary from writing.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **head chef** writes the recipe book; assistants copy each change into their own books. Anyone can read a copy. If the chef leaves, one assistant is promoted, ideally the one with the most up-to-date book.

## Single primary

```text
writes --> [primary] --log--> [replica 1] --> reads
                      \--log--> [replica 2] --> reads
```

## Other shapes

| Shape | Good for | Difficulty |
|---|---|---|
| multi-primary | writes in several regions | conflicts |
| leaderless | high write availability | quorums and repair |

## Acknowledgement

```text
async:     client <- ok   (copy later)         fastest, can lose data
semi-sync: ok after one replica has it         middle
majority:  ok after most members have it       survives one primary loss
```

In MongoDB this is the write concern, for example `w: "majority"`.

## Failover

Detect (missed heartbeats), elect, redirect clients, and stop the old primary from writing. Short timeouts cause false alarms; long ones prolong outages.

```js
const canElect = (alive, total) => alive > total / 2;
console.log(canElect(2, 3), canElect(1, 3), canElect(2, 4));   // -> true false false
```

Four members tolerate only one failure, the same as three.

## Backups

Keep point-in-time recovery stored separately, and restore it regularly to prove it works.

## Common mistakes

- - Assuming replicas are always current.
- - Failover without client retry logic.
- - Counting a replica as a backup.
- - Even-sized groups with no tie breaker.
- - Never measuring lag.

## Interview questions

**1. Why replicate?**
Availability, read scaling, lower latency near users and safer maintenance.

**2. What can be lost with asynchronous replication?**
Writes acknowledged by the primary that had not reached the promoted replica.

**3. What is split brain?**
Two nodes both acting as primary; majority elections and fencing prevent it.

**4. Do replicas help write throughput?**
No, each replica applies every write; sharding spreads writes.

**5. How should an app behave during failover?**
Retry safe operations with backoff, use idempotency for writes and surface a clear temporary error.
