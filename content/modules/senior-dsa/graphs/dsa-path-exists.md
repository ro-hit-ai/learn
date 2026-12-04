# Find if a path exists

**Difficulty:** Easy · about 20 minutes

An undirected graph has vertices `0..n-1` and the given `edges`. Return `true` if `source` can reach `destination`.

## Examples

```js
validPath(3, [[0, 1], [1, 2], [2, 0]], 0, 2)
// → true
validPath(6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5)
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Adding each edge in only one direction.
- Scanning the whole edge list at every step.
