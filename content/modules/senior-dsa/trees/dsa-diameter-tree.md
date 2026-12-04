# Diameter of a binary tree

**Difficulty:** Easy · about 20 minutes

Return the length, **in edges**, of the longest path between any two nodes. The path need not pass through the root.

## Examples

```js
diameter(buildTree([1, 2, 3, 4, 5]))
// → 3
diameter(buildTree([1, 2]))
// → 1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Only measuring through the root.
- Calling a height function separately at every node, which is quadratic.
- Keeping the best in a global that is never reset.
