# Sharding (STRETCH)

## 5-minute revision card

**Key rules**

- Shard only when one replica set is not enough.
- Pick a key with high cardinality and even load.
- Queries should include the shard key.
- Ever-increasing keys create a hot shard with ranges.
- Each shard is itself a replica set.

**3 gotchas**

- Queries without the key go to every shard.
- A popular single value cannot be split.
- Changing the key later is a major operation.

**3 interview one-liners**

- *mongos?* The router applications talk to.
- *Config servers?* Hold the metadata of which chunk lives where.
- *Hashed key?* Spreads writes but loses range locality.

---

**Track:** Senior · **Level:** STRETCH. No sharded cluster was started: the cluster commands here were **not run**. The lab simulates routing.

## Mental model

A **library split across buildings**: with a good catalogue rule you walk to one building; otherwise you search them all.

## Pieces

```text
app -> mongos -> shard A (replica set)
              -> shard B (replica set)
         config servers: chunk map
```

## Commands (not run here)

```text
sh.enableSharding('shop')
sh.shardCollection('shop.orders', { customerId: 'hashed' })
```

## Range routing

```js
const chunks = [[0, 100, 'A'], [100, 200, 'B'], [200, Infinity, 'C']];
const route = (k) => chunks.find(([lo, hi]) => k >= lo && k < hi)[2];
console.log([5, 100, 999].map(route).join());   // -> A,B,C
```

## Key choice

```text
cardinality   many distinct values
frequency     no single value dominates
monotonic     avoid with ranged keys
queries       include the key
```

## Common mistakes

- - Sharding too early.
- - Low cardinality keys.
- - Timestamp range keys.
- - Ignoring query patterns.
- - Cross-shard transactions everywhere.

## Interview questions

**1. What is sharding?**
Distributing a collection's data across several replica sets by a shard key.

**2. What makes a good shard key?**
High cardinality, even frequency, not monotonically increasing for ranges, and present in common queries.

**3. Targeted versus scatter-gather?**
Routed to specific shards versus broadcast to all.

**4. Replication versus sharding?**
Copies for availability versus partitions for capacity.

**5. What before sharding?**
Indexes, schema fixes, caching and bigger hardware.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const shardOf = (id) => id % 3;
const writes = [3, 6, 9, 12].map(shardOf);
console.log(new Set(writes).size);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
```

A poor function, or keys sharing a pattern, sends everything to one shard.
