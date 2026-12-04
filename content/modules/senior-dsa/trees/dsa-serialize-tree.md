# Serialize and deserialize a binary tree

**Difficulty:** Hard · STRETCH · about 50 minutes

Write `serialize(root)` returning a **string** and `deserialize(text)` rebuilding an equal tree. Values are integers and may repeat or be negative.

## Examples

```js
round([1, 2, 3, null, null, 4, 5])
// → [1, 2, 3, null, null, 4, 5]
round([])
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Omitting null markers.
- Joining without separators.
- Using recursion that overflows on a degenerate tree.
