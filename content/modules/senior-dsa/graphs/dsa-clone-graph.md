# Clone a graph

**Difficulty:** Medium · about 35 minutes

Each node is `{ val, neighbors }` in a connected undirected graph. Return a **deep copy** of the graph reachable from `node` (or `null`). `make(adj)` builds a graph from neighbour lists of 1-based values and returns node 1.

## Examples

```js
dump(cloneGraph(make([[2, 4], [1, 3], [2, 4], [1, 3]])))
// → [[2, 4], [1, 3], [2, 4], [1, 3]]
cloneGraph(null)
// → null
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Linking copies to original neighbours.
- Creating a new copy each time a node is seen.
