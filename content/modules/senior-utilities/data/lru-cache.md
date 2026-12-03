# LRU cache

## 5-minute revision card

**Key rules**

- Evict the least recently **used** entry.
- Both reads and writes refresh recency.
- A Map iterates in insertion order.
- Delete and re-insert to move to the end.
- Classic design: hash map plus doubly linked list.

**3 gotchas**

- Updating a key without refreshing its position.
- Evicting before checking whether the key already exists.
- Treating a stored undefined as missing.

**3 interview one-liners**

- *Why Map and list?* Map finds nodes in O(1); the list reorders in O(1).
- *Which end is evicted?* The least recently used.
- *LRU vs LFU?* Recency versus frequency.

---

**Track:** Senior · **Level:** CORE. Asked in both utility and algorithm rounds.

## Mental model

A **desk with room for n books**. Each time you use one it goes on top of the pile. When a new book needs space, the one at the bottom goes back to the shelf.

## With Map

```js
const m = new Map([['a', 1], ['b', 2]]);
const v = m.get('a');
m.delete('a');
m.set('a', v);
console.log([...m.keys()].join());        // -> b,a
console.log(m.keys().next().value);       // -> b
```

## The linked-list design

```text
head <-> [most recent] <-> ... <-> [least recent] <-> tail
map: key -> node
```

get: unlink the node and move it behind head. put: insert or move; if over capacity, remove the node before tail and delete its key. Sentinel head and tail nodes remove edge cases.

## Time to live

Store an expiry and check it on read; inject `now` to test it.

## Common mistakes

- - Using an array and `indexOf`, which is O(n).
- - Forgetting to remove the evicted key from the map.
- - Not refreshing on update.
- - Capacity zero not considered.
- - Real clocks in tests.

## Interview questions

**1. Design an LRU cache with O(1) operations.**
A hash map from key to node in a doubly linked list ordered by recency; JavaScript's ordered Map can play both roles.

**2. Why doubly linked?**
Removing an arbitrary node in O(1) needs its predecessor.

**3. How add expiry?**
Store a timestamp and treat expired entries as missing, optionally sweeping periodically.

**4. How make it thread or process safe at scale?**
JavaScript is single threaded per isolate; across processes use a shared store such as Redis with its eviction policies.

**5. What is a cache stampede?**
Many misses recomputing the same key at once; prevent it by sharing the in-flight promise or locking.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const c = new Map();
c.set(1, 'a').set(2, 'b').set(1, 'A');
console.log([...c.keys()].join());
c.delete(1);
c.set(1, 'a');
console.log([...c.keys()].join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1,2
2,1
```

Setting an existing key keeps its position; only delete then set moves it to the end.
