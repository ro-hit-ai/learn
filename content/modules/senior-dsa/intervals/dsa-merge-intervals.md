# Merge intervals

**Difficulty:** Medium · about 35 minutes

Merge all overlapping intervals (touching ends count as overlapping) and return them sorted by start.

## Examples

```js
mergeIntervals([[1, 3], [2, 6], [8, 10], [15, 18]])
// → [[1, 6], [8, 10], [15, 18]]
mergeIntervals([[1, 4], [4, 5]])
// → [[1, 5]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Overwriting the end instead of taking the maximum.
- Pushing the original arrays and then mutating them.
