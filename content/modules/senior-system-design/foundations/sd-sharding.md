# Sharding and consistent hashing

## 5-minute revision card

**Key rules**

- Shard when one primary cannot hold the data or the writes.
- A good key has many values, even load and appears in common queries.
- Queries without the key hit every shard.
- Consistent hashing moves few keys when nodes change.
- Virtual nodes even out the load.

**3 gotchas**

- A monotonically increasing key sends all new writes to one range.
- `hash % n` moves most keys when n changes.
- One celebrity user overloads a single shard.

**3 interview one-liners**

- *Range vs hash sharding?* Ordered scans versus even spread.
- *Scatter-gather?* Asking every shard and merging.
- *Virtual nodes?* Many ring positions per server.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Splitting a library across **buildings**. The rule that decides a book's building must be quick to apply, spread books evenly, and not require moving everything when a building opens.

## Routing

```text
query(userId=42) -> router -> shard 2
query(city="x")  -> router -> shard 1,2,3 (scatter-gather)
```

## Why modulo hurts

```js
const moved = (keys, a, b) => keys.filter((k) => k % a !== k % b).length;
const keys = Array.from({ length: 1000 }, (_, i) => i);
console.log(moved(keys, 4, 5));   // -> 800
```

Adding one server to four moved 80% of keys.

## The ring

```text
          0
     C .-----. A        a key goes clockwise to the
      /       \         first node position it meets
     |    ring |        removing B moves only B's keys
      \       /         to the next node
       '-----' B
```

Each server takes many positions (virtual nodes) so ranges are similar in size, and a removed server's load spreads across several others.

## Choosing a key

| Candidate | Problem or merit |
|---|---|
| country | too few values, uneven |
| created time | new writes pile on one shard |
| user id (hashed) | even; per-user queries stay on one shard |
| tenant + user | keeps tenants together, splits large ones |

## Before sharding

Indexes, query fixes, caching, a bigger machine, archiving and read replicas are all cheaper to run.

## Common mistakes

- - Sharding too early.
- - A key that most queries do not include.
- - Ignoring cross-shard transactions and unique constraints.
- - No plan to rebalance.
- - No monitoring per shard.

## Interview questions

**1. How do you pick a shard key?**
High cardinality, even distribution of data and traffic, present in the main queries, and not monotonically increasing for range sharding.

**2. How does consistent hashing work?**
Nodes and keys are hashed onto a ring; a key belongs to the next node clockwise, so membership changes affect only neighbouring ranges.

**3. How do you handle a hot key?**
Add a suffix to split writes and merge on read, cache it, or give it a dedicated partition.

**4. How do you enforce a global unique value?**
Make it part of the shard key, or keep a separate lookup collection keyed by that value.

**5. What gets harder after sharding?**
Joins, transactions, unique constraints, global ordering, backups and rebalancing.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const shard = (id) => id % 3;
const counts = [0, 0, 0];
for (const id of [3, 6, 9, 12, 4]) counts[shard(id)] += 1;
console.log(counts.join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
4,1,0
```

Most of these ids are multiples of three, so a pattern in the keys becomes skew in the shards.
