# Design: distributed cache

## 5-minute revision card

**Key rules**

- Partition with consistent hashing or fixed slots.
- Replicate if losing a node would crush the source.
- Bound memory and choose eviction.
- Operations should be constant time.
- A miss must always be safe.

**3 gotchas**

- All traffic for one key on one node.
- Cold cache after a restart overwhelming the database.
- Clients with different views of the node list.

**3 interview one-liners**

- *Slots?* A fixed number of buckets assigned to nodes.
- *Smart client?* One that routes straight to the right node.
- *Warm-up?* Filling a new node before it takes full load.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A row of **lockers across several rooms**, with a printed table saying which room holds which numbers. Adding a room moves only some lockers.

## Requirements

get, set with expiry, delete; sub-millisecond service; scales and survives node loss; data may be lost.

## Estimates

```js
const items = 500_000_000, bytes = 1000, node = 64e9 * 0.75;
console.log(Math.ceil((items * bytes) / node));   // -> 11
```

500 GB of values needs about 11 nodes of 64 GB with a quarter left for overhead, doubled with one replica each.

## Slots

```text
key -> hash % 16384 slots -> slot table -> node
move a slot = copy its keys, then update the table
```

## Layout

```text
client (slot table) --> primary A --async--> replica A'
                    --> primary B --async--> replica B'
cluster manager: heartbeats, promotion
```

## Inside a node

A hash map plus an eviction structure (LRU or LFU, often approximated by sampling) and lazy plus periodic expiry.

## Hot keys

Local client caching with short TTLs, key replication with suffixes, or read from replicas.

## Common mistakes

- - Modulo on node count.
- - No memory limit.
- - Very large values.
- - Treating it as a database.
- - Ignoring connection limits.

## Interview questions

**1. How do clients find a key?**
Hash it to a slot or ring position and consult a shared mapping, directly or through a proxy.

**2. What happens when a node dies?**
A replica is promoted; without one its keys miss and are reloaded under protection.

**3. Why async replication?**
To keep writes fast; some recent writes may be lost, which a cache tolerates.

**4. How is expiry implemented?**
Check on access and sample periodically to reclaim memory.

**5. How add capacity safely?**
Move slots gradually and watch the hit rate.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const slot = (k, n) => k % n;
console.log(slot(10, 16), slot(26, 16));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
10 10
```

Different keys share a slot; the node stores the full key to tell them apart.
