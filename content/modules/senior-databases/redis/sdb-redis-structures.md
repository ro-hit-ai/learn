# Redis data structures

## 5-minute revision card

**Key rules**

- Choose the structure from the question you will ask.
- Name keys consistently.
- Set expiry on temporary data.
- Avoid commands that walk everything.
- Decide what happens when memory is full.

**3 gotchas**

- Overwriting a key with SET removes its expiry by default.
- KEYS blocks the server on large data.
- Very large collections make single commands slow.

**3 interview one-liners**

- *Leaderboard?* Sorted set.
- *Unique visitors approximately?* HyperLogLog.
- *Single threaded?* Commands execute one at a time, so each is atomic.

---

**Track:** Senior · **Level:** CORE. No Redis server was available, so **Redis commands were not run**. The lab uses a fake client supplied by the tests.

## Mental model

A **workbench with different containers**: a labelled jar (string), a drawer with compartments (hash), a queue of trays (list), a bag without duplicates (set), a ranked shelf (sorted set).

## Structures

```text
string      counters, cached JSON
hash        object fields
list        queue, latest items
set         membership, tags
sorted set  ranking, time ordering
stream      append-only event log
```

## Commands (not run here)

```text
INCR page:7:views
HSET user:1 name Asha plan free
LPUSH recent:1 item9      LTRIM recent:1 0 9
SADD online u1            SISMEMBER online u1
ZINCRBY board 5 asha      ZRANGE board 0 2 REV WITHSCORES
EXPIRE session:abc 1800
```

## Ranking idea in plain JavaScript

```js
const board = new Map([['a', 5], ['b', 9], ['c', 7]]);
console.log([...board].sort((x, y) => y[1] - x[1]).map((e) => e[0]).join());   // -> b,c,a
```

A sorted set keeps this order as data arrives.

## Common mistakes

- - Storing everything as one JSON string.
- - No expiry.
- - KEYS in production.
- - Unbounded lists.
- - Treating Redis as the only copy without persistence settings.

## Interview questions

**1. Which structure for a leaderboard?**
A sorted set with scores.

**2. Why is Redis fast?**
Data is in memory with efficient structures and simple execution.

**3. How persist data?**
Snapshots, append-only files or both, each with trade-offs.

**4. What is eviction?**
Removing keys under memory pressure according to a policy.

**5. Hash or JSON string?**
A hash allows reading and updating individual fields.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const list = [];
for (const x of ['a', 'b', 'c', 'd']) { list.unshift(x); list.splice(3); }
console.log(list.join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
d,c,b
```

This mirrors LPUSH followed by LTRIM 0 2: newest first, bounded to three.
