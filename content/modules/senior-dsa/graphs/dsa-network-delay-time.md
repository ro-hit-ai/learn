# Network delay time

**Difficulty:** Medium · about 35 minutes

`times` lists directed edges `[from, to, weight]` over nodes `1..n`, weights non-negative. A signal starts at node `k`. Return the time until **every** node has received it, or `-1`.

## Examples

```js
networkDelayTime([[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2)
// → 2
networkDelayTime([[1, 2, 1]], 2, 2)
// → -1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using BFS on weighted edges.
- Processing stale heap entries without checking.
- Ignoring unreachable nodes.
