# Replication

## 5-minute revision card

**Key rules**

- Writes go to the primary.
- A primary needs a majority of voting members.
- Majority write concern survives failover.
- Secondary reads can be stale.
- Applications must expect brief interruptions.

**3 gotchas**

- Two members cannot elect a primary after losing one.
- Acknowledged by the primary alone can be rolled back.
- Replication is not a backup.

**3 interview one-liners**

- *Oplog?* The capped log that secondaries copy and apply.
- *Majority of 5?* 3.
- *Read your writes on secondaries?* Needs causal consistency or primary reads.

---

**Track:** Senior · **Level:** CORE. Samples run on a one-node replica set. A three-member failover was **not run**.

## Mental model

A **clerk with assistants copying the ledger**. If the clerk vanishes, the assistants vote, but only if most of them can talk to each other.

## Shape

```text
client --writes--> PRIMARY --oplog--> SECONDARY
                          \--oplog--> SECONDARY
primary lost -> majority elects a new one
```

## Majority arithmetic

```js
const majority = (n) => Math.floor(n / 2) + 1;
console.log([1, 2, 3, 4, 5].map(majority).join(), [3, 4, 5].map((n) => n - majority(n)).join());   // -> 1,2,2,3,3 1,1,2
```

## Ask the server

```js
import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27020/?directConnection=true');
const hello = await client.db('admin').command({ hello: 1 });
console.log(hello.setName, hello.isWritablePrimary);   // -> rs0 true
await client.close();
```

## Try failover yourself (not run here)

```text
start three mongod with the same --replSet, rs.initiate with three members,
then rs.stepDown() and watch rs.status()
```

## Common mistakes

- - Even number of voters without reason.
- - Reading from secondaries and expecting fresh data.
- - No retry handling.
- - All members in one failure zone.
- - No backups.

## Interview questions

**1. What is a replica set?**
A group of servers holding the same data with one primary and secondaries.

**2. How does failover work?**
Members detect the loss and a majority elects a new primary.

**3. What does w majority guarantee?**
The write is on most voting members and will survive failover.

**4. When read from secondaries?**
For workloads tolerating staleness, such as some reports.

**5. What is rollback?**
Undoing writes on a former primary that were not replicated to the majority.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const canElect = (total, alive) => alive > total / 2;
console.log(canElect(3, 2), canElect(4, 2), canElect(5, 3));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false true
```

A strict majority is required, so an even split cannot elect.
