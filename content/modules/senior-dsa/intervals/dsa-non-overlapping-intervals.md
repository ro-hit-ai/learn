# Non-overlapping intervals

**Difficulty:** Medium · about 35 minutes

Return the minimum number of intervals to remove so the rest do not overlap. Touching ends do not overlap.

## Examples

```js
eraseOverlapIntervals([[1, 2], [2, 3], [3, 4], [1, 3]])
// → 1
eraseOverlapIntervals([[1, 2], [1, 2], [1, 2]])
// → 2
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Sorting by start and keeping the first.
- Treating touching intervals as overlapping.
