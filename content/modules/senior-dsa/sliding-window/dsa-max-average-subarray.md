# Maximum average subarray

**Difficulty:** Easy · about 20 minutes

Return the largest average of any contiguous subarray of exactly `k` elements (`1 <= k <= nums.length`).

## Examples

```js
findMaxAverage([1, 12, -5, -6, 50, 3], 4)
// → 12.75
findMaxAverage([5], 1)
// → 5
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Starting the best at 0, wrong for negative arrays.
- Re-summing each window.
