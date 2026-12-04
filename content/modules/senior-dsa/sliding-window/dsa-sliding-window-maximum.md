# Sliding window maximum

**Difficulty:** Hard · STRETCH · about 50 minutes

Return the maximum of every window of `k` consecutive elements (`1 <= k <= nums.length`). Required: linear or `n log k` time.

## Examples

```js
maxSlidingWindow([1, 3, -1, -3, 5, 3, 6, 7], 3)
// → [3, 3, 5, 5, 6, 7]
maxSlidingWindow([1], 1)
// → [1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Calling Math.max on every window.
- Storing values instead of indices, so expiry cannot be detected.
