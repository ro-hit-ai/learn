# Redundant connection

**Difficulty:** Medium · about 35 minutes

A tree on nodes `1..n` had **one extra edge** added. Given the `n` edges in order, return the edge that can be removed to leave a tree; if several could, return the one appearing last.

## Examples

```js
findRedundantConnection([[1, 2], [1, 3], [2, 3]])
// → [2, 3]
findRedundantConnection([[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]])
// → [1, 4]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Running a fresh search per edge, which is quadratic.
- Sorting or reordering the edge before returning it.
