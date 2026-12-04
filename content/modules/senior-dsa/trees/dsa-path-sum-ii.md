# Path sum: all root-to-leaf paths

**Difficulty:** Medium · about 35 minutes

Return every root-to-leaf path whose values add up to `target`, each as an array, ordered from left to right.

## Examples

```js
pathSum(buildTree([5, 4, 8, 11, null, 13, 4, 7, 2, null, null, 5, 1]), 22)
// → [[5, 4, 11, 2], [5, 8, 4, 5]]
pathSum(buildTree([1, 2, 3]), 5)
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Saving the shared path array without copying.
- Stopping early on a large sum, which is wrong with negatives.
- Accepting a path that ends at a non-leaf.
