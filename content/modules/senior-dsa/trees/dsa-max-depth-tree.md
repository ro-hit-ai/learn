# Maximum depth of a binary tree

**Difficulty:** Easy · about 20 minutes

Return the number of nodes on the longest path from the root down to a leaf. Nodes look like `{ val, left, right }`. `buildTree` takes values level by level, with `null` for a missing child.

## Examples

```js
maxDepth(buildTree([3, 9, 20, null, null, 15, 7]))
// → 3
maxDepth(buildTree([1, null, 2]))
// → 2
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Counting edges instead of nodes.
- Missing the empty-tree base case.
