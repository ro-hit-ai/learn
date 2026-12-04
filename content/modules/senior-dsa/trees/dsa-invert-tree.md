# Invert a binary tree

**Difficulty:** Easy · about 20 minutes

Swap the left and right child of **every** node and return the root. `toList` gives the level-order form back.

## Examples

```js
toList(invertTree(buildTree([4, 2, 7, 1, 3, 6, 9])))
// → [4, 7, 2, 9, 6, 3, 1]
toList(invertTree(buildTree([1, 2])))
// → [1, null, 2]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Assigning left before reading its old value.
- Swapping only at the root.
