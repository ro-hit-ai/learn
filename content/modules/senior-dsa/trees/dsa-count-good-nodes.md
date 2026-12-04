# Count good nodes

**Difficulty:** Medium · about 35 minutes

A node is **good** if no node on the path from the root to it has a greater value. Return the number of good nodes.

## Examples

```js
goodNodes(buildTree([3, 1, 4, 3, null, 1, 5]))
// → 4
goodNodes(buildTree([3, 3, null, 4, 2]))
// → 3
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Starting the maximum at 0.
- Using > so equal values are not counted.
