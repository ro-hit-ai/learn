# Count connected components

**Difficulty:** Medium · about 35 minutes

Given `n` vertices `0..n-1` and undirected `edges`, return the number of connected components.

## Examples

```js
countComponents(5, [[0, 1], [1, 2], [3, 4]])
// → 2
countComponents(4, [])
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Decreasing the count for an edge inside one component.
- Omitting path compression, which can make chains quadratic.
