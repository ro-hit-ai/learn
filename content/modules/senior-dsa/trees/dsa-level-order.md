# Level order traversal

**Difficulty:** Medium · about 35 minutes

Return the values level by level, as an array of arrays.

## Examples

```js
levelOrder(buildTree([3, 9, 20, null, null, 15, 7]))
// → [[3], [9, 20], [15, 7]]
levelOrder(buildTree([]))
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Mixing levels by not separating them.
- Calling shift on a very long queue.
- Filtering values instead of nodes, which drops zeros.
