# Minimum size subarray sum

**Difficulty:** Medium · about 35 minutes

`nums` holds positive integers. Return the length of the shortest contiguous subarray with sum at least `target`, or `0` if none.

## Examples

```js
minSubArrayLen(7, [2, 3, 1, 2, 4, 3])
// → 2
minSubArrayLen(4, [1, 4, 4])
// → 1
minSubArrayLen(11, [1, 1, 1, 1])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Shrinking once with if instead of while.
- Returning Infinity when nothing qualifies.
