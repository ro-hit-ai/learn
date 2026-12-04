# Subtree of another tree

**Difficulty:** Easy · about 20 minutes

Return `true` if some node of `root`, with **all** its descendants, is identical to `sub`.

## Examples

```js
isSubtree(buildTree([3, 4, 5, 1, 2]), buildTree([4, 1, 2]))
// → true
isSubtree(buildTree([3, 4, 5, 1, 2, null, null, null, null, 0]), buildTree([4, 1, 2]))
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Accepting a partial match that has extra descendants.
- Serialising without delimiters or null markers.
