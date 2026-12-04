# Minimum interval for each query

**Difficulty:** Hard · STRETCH · about 50 minutes

For each query point, return the length (`end - start + 1`) of the smallest closed interval containing it, or `-1`. Return answers in the original query order. Required: better than intervals × queries.

## Examples

```js
minInterval([[1, 4], [2, 4], [3, 6], [4, 4]], [2, 3, 4, 5])
// → [3, 3, 1, 4]
minInterval([[2, 3], [2, 5], [1, 8], [20, 25]], [2, 19, 5, 22])
// → [2, -1, 4, 6]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Returning answers in sorted order.
- Scanning the whole heap to remove expired intervals instead of discarding them when they reach the top.
- Forgetting the +1 in the length.
