# Balanced binary tree

**Difficulty:** Easy · about 20 minutes

Return `true` if, at **every** node, the heights of the two subtrees differ by at most one.

## Examples

```js
isBalanced(buildTree([3, 9, 20, null, null, 15, 7]))
// → true
isBalanced(buildTree([1, 2, 2, 3, 3, null, null, 4, 4]))
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Recomputing heights at each node.
- Testing only the root's two sides.
