# Python coding round 2: heaps, intervals, graphs and an LRU cache

## 5-minute revision card

**Key rules**

- "The k best" or "always the smallest next" means a **heap**.
- Intervals: **sort by start** first. Almost every solution begins there.
- Fewest steps means **BFS** with a queue. "Is there any way?" can be DFS.
- Mark a place as visited when you **put it in** the queue, not when you take it out.
- An LRU cache needs a dict for finding and an order for forgetting. `OrderedDict` has both.

**3 gotchas**

- `list.pop(0)` as a queue. It moves all the others each time. Use `deque.popleft()`.
- `heapq` is a min-heap. For the biggest, store negative numbers.
- Ends that touch: is a meeting until 10 in the way of one from 10? Ask.

**3 interview one-liners**

- *Heap or sort?* For k of n, a heap of size k costs n log k. If you need all in order, sort.
- *BFS or DFS?* BFS finds the shortest way if all steps cost the same. DFS is simpler for "everything that's connected".
- *How does an LRU cache get O(1)?* The dict finds the entry, and a doubly linked list moves it to the end.

---

**Track:** AI Engineer · **Interview prep (stretch)**.

## Mental model

Four tools in a **small toolbox**. The heap is a waiting room where the most urgent person always sits at the door. Sorted intervals are a calendar. BFS is water that flows from a point, one step in every direction. And the LRU cache is a small desk: if you need space, the paper you haven't touched for the longest time goes.

## Heaps

```python
# heap.py
import heapq

queue = []
for job in [(3, "report"), (1, "fire"), (2, "mail")]:
    heapq.heappush(queue, job)              # log n
print(heapq.heappop(queue))                 # (1, 'fire'): always the smallest, log n
print(heapq.nlargest(2, [5, 9, 1, 7]))      # [9, 7]
```

Tuples are compared from left to right. If two priorities are equal, Python compares the second part. If those can't be compared (two dicts), it fails, so put a counter in between: `(priority, number, job)`.

## Intervals

*How many rooms do we need?* Sort by start. Keep the **end times** of the running meetings in a heap. Before each new meeting, take out all that are over. The largest size of the heap is the answer.

```text
9-10, 9-12, 10-11, 11-13
at 9:  [10]        at 9: [10, 12]      at 10: 10 is over -> [11, 12]      at 11: 11 is over -> [12, 13]
most at the same time: 2
```

Merging intervals starts the same way: sort, and compare each start with the end of the last one.

## BFS on a grid

```text
queue = [(start, 0)]    seen = {start}
take the oldest place   -> goal? its number is the answer
for each free neighbour that's not in seen: add it to seen, and to the queue with number + 1
```

Because the queue is first in, first out, all places with 3 steps come before those with 4. So the first time you reach the goal is the shortest way. Cost: each place once, O(rows × columns).

For an AI engineer graphs aren't only a game: dependencies of tasks, links between documents, steps of an agent.

## Worked example: the LRU cache

This one comes up again and again, also in AI interviews, because embedding and answer caches work like this.

1. **What's needed?** `get` and `put` in O(1), and the entry that wasn't used for the longest time must go.
2. **A dict alone** finds fast. But which one is the oldest?
3. **`OrderedDict`** remembers the order. `move_to_end(key)` says "just used", `popitem(last=False)` removes the oldest.
4. **The trap:** `get` counts as use too. And writing an existing key also moves it to the end.

If they say "without `OrderedDict`": a dict from key to node, and a doubly linked list with two dummy nodes at the ends. Taking a node out and adding it at the end are both O(1).

In real code you'd write `functools.lru_cache`. Say so, and then build it anyway.

## Common mistakes

- Marking visited too late. The same place is then in the queue many times.
- Forgetting the goal that equals the start: 0 steps.
- Sorting intervals by end for a task that needs the start.
- `grid[-1]`. Python doesn't complain, it takes the last row. Check `0 <= r`.

## Interview questions

**1. You need the 10 most common words of a 100 GB file.**
Read it as a stream and count in a dict if the different words fit into memory. Then `heapq.nlargest(10, ...)`. If they don't fit, split by hash into files, count each, and join the results.

**2. Steps on the grid now have different costs. What changes?**
BFS is no longer right. Dijkstra: a heap with the total cost, and always take the cheapest place next.

**3. Is your LRU cache safe with several threads?**
No. `move_to_end` and `popitem` together need a lock. For one process a simple lock is enough.

**4. Why not a list for the order in the LRU cache?**
Removing from the middle of a list costs O(n).

**5. How would entries also expire after ten minutes?**
Store the time with the value, and check it in `get`. Expired ones count as missing. I'd pass the clock in, so a test doesn't need to wait.

## Predict the output

```python
import heapq
from collections import OrderedDict

h = [5, 1, 4]
heapq.heapify(h)
print(heapq.heappushpop(h, 0), heapq.heappop(h))

d = OrderedDict(a=1, b=2, c=3)
d.move_to_end("a")
d.popitem(last=False)
print(list(d))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 1
['c', 'a']
```

`heappushpop` adds and then takes the smallest, which is the 0 itself. In the dict, `a` moves to the end, so `b` is now the oldest and leaves.
