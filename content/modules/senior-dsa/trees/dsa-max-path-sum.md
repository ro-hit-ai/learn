# Binary tree maximum path sum

**Difficulty:** Hard · STRETCH · about 50 minutes

A path is any chain of connected nodes with no node repeated; it need not include the root. Return the largest sum of any non-empty path.

## Examples

```js
maxPathSum(buildTree([1, 2, 3]))
// → 6
maxPathSum(buildTree([-10, 9, 20, null, null, 15, 7]))
// → 42
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Returning both arms to the parent.
- Initialising the best to 0, wrong for all-negative trees.
