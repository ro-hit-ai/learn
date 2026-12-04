# Same tree

**Difficulty:** Easy · about 20 minutes

Return `true` if two binary trees have the same shape and the same values.

## Examples

```js
isSameTree(buildTree([1, 2, 3]), buildTree([1, 2, 3]))
// → true
isSameTree(buildTree([1, 2]), buildTree([1, null, 2]))
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing traversal lists without null markers, which loses shape.
- Using truthiness on values, so 0 looks missing.
