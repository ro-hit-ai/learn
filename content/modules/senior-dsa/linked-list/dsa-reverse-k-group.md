# Reverse nodes in groups of K

**Difficulty:** Hard · STRETCH · about 50 minutes

Reverse the nodes `k` at a time, relinking nodes (do not just swap values). A final group shorter than `k` stays as it is. Return the new head.

## Examples

```js
toArray(reverseKGroup(fromArray([1, 2, 3, 4, 5]), 2))
// → [2, 1, 4, 3, 5]
toArray(reverseKGroup(fromArray([1, 2, 3, 4, 5]), 3))
// → [3, 2, 1, 4, 5]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Reversing the short final group.
- Losing the connection from the previous block.
- Recursing once per group on huge lists.
