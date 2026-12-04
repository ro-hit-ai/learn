# Kth smallest in a BST

**Difficulty:** Medium · about 35 minutes

Return the `k`-th smallest value (1-based) in a binary search tree. `k` is valid. Try to stop early.

## Examples

```js
kthSmallest(buildTree([3, 1, 4, null, 2]), 1)
// → 1
kthSmallest(buildTree([5, 3, 6, 2, 4, null, null, 1]), 3)
// → 3
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Collecting and sorting every value.
- Recursing on a degenerate tree and overflowing.
