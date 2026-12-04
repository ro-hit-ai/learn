# Median of two sorted arrays

**Difficulty:** Hard · STRETCH · about 50 minutes

Return the median of the combined values of two sorted arrays (not both empty). Required: `O(log(min(m, n)))`.

## Examples

```js
findMedianSortedArrays([1, 3], [2])
// → 2
findMedianSortedArrays([1, 2], [3, 4])
// → 2.5
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Merging the arrays, which is linear.
- Searching the longer array, which can make j negative.
- Mishandling odd totals.
