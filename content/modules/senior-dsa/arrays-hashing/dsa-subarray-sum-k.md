# Subarray sum equals K

**Difficulty:** Medium · about 35 minutes

Count the contiguous subarrays of `nums` whose sum is exactly `k`. Values may be negative.

## Examples

```js
subarraySum([1, 1, 1], 2)
// → 2
subarraySum([1, 2, 3], 3)
// → 2
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using a sliding window, which fails with negative numbers.
- Forgetting the empty prefix.
- Storing before looking up, which miscounts when k is 0.
