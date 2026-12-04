# Build a tree from traversals

**Difficulty:** Medium · about 35 minutes

Given the preorder and inorder traversals of a tree with **distinct** values, rebuild it and return the root.

## Examples

```js
toList(buildFromTraversals([3, 9, 20, 15, 7], [9, 3, 15, 20, 7]))
// → [3, 9, 20, null, null, 15, 7]
toList(buildFromTraversals([1, 2], [2, 1]))
// → [1, 2]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using indexOf and slice at every node, which is quadratic.
- Building the right subtree before the left while consuming preorder.
