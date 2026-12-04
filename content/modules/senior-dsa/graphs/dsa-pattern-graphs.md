# Pattern: graphs

## 5-minute revision card

**Key rules**

- Build an adjacency list first.
- Always keep a visited set.
- BFS gives fewest edges in unweighted graphs.
- A grid is a graph with four neighbours.
- Topological order exists only without cycles.

**3 gotchas**

- Marking visited on removal lets duplicates flood the queue.
- Forgetting disconnected parts.
- Mixing up edge direction.

**3 interview one-liners**

- *Shortest unweighted path?* BFS.
- *Prerequisites?* Topological sort.
- *Connectivity as edges arrive?* Union-find.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **road map**: places are nodes, roads are edges, and a chalk mark stops you walking in circles.

## Representation

```text
edges [0,1] [0,2] [2,3]      adjacency
0: 1 2
1: 0
2: 0 3
3: 2
```

## BFS distances

```js
const g = [[1, 2], [3], [3], []];
const dist = [0, -1, -1, -1];
const q = [0];
for (let i = 0; i < q.length; i++) for (const v of g[q[i]]) if (dist[v] === -1) { dist[v] = dist[q[i]] + 1; q.push(v); }
console.log(dist.join());   // -> 0,1,1,2
```

## Topological order

```js
const next = [[1], [2], []], need = [0, 1, 1];
const ready = [0], order = [];
while (ready.length) { const u = ready.pop(); order.push(u); for (const v of next[u]) if (--need[v] === 0) ready.push(v); }
console.log(order.join());   // -> 0,1,2
```

## Union-find

```js
const p = [0, 1, 2, 3];
const find = (x) => (p[x] === x ? x : (p[x] = find(p[x])));
const union = (a, b) => (p[find(a)] = find(b));
union(0, 1); union(2, 3);
console.log(find(0) === find(1), find(1) === find(2));   // -> true false
```

Weighted shortest paths with non-negative weights use Dijkstra's algorithm with a priority queue.

## Common mistakes

- - No visited set.
- - Using DFS for shortest paths.
- - Recursing deeply on big grids.
- - Using shift on huge queues.
- - Not checking grid bounds.

## Interview questions

**1. BFS or DFS?**
BFS for fewest steps; DFS for exploring structure, components and cycles.

**2. How detect a cycle in a directed graph?**
DFS with three colours, or a topological sort that cannot place every node.

**3. Complexity of traversal?**
Proportional to vertices plus edges.

**4. What is union-find for?**
Merging sets and testing membership almost in constant time.

**5. When Dijkstra?**
Weighted graphs with non-negative edges.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const q = [1], seen = new Set([1]), out = [];
const g = { 1: [2, 3], 2: [3], 3: [1] };
while (q.length) { const u = q.shift(); out.push(u); for (const v of g[u]) if (!seen.has(v)) { seen.add(v); q.push(v); } }
console.log(out.join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1,2,3
```

Marking on insertion means 3 is queued once even though two nodes point to it.
