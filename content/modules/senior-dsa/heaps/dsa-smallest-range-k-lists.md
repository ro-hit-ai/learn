# Smallest range covering K lists

**Difficulty:** Hard · STRETCH · about 50 minutes

You have `k` non-empty ascending lists. Return the smallest range `[lo, hi]` containing at least one number from every list. Smaller width wins; for equal width, the smaller `lo`.

## Examples

```js
smallestRange([[4, 10, 15, 24, 26], [0, 9, 12, 20], [5, 18, 22, 30]])
// → [20, 24]
smallestRange([[1, 2, 3], [1, 2, 3]])
// → [1, 1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Merging and testing every window without tracking coverage.
- Continuing after one list is exhausted.
