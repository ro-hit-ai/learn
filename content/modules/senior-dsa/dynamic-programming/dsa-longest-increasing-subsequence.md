# Longest increasing subsequence

**Difficulty:** Medium · about 35 minutes

Return the length of the longest **strictly** increasing subsequence (elements need not be adjacent). Aim for `O(n log n)`.

## Examples

```js
lengthOfLIS([10, 9, 2, 5, 3, 7, 101, 18])
// → 4
lengthOfLIS([7, 7, 7])
// → 1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Reading the tails array as the actual subsequence.
- Using upper bound, which counts equal values.
