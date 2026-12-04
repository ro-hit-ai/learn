# Partition equal subset sum

**Difficulty:** Medium · about 35 minutes

`nums` holds positive integers. Return `true` if it can be split into two groups with equal sums.

## Examples

```js
canPartition([1, 5, 11, 5])
// → true
canPartition([1, 2, 3, 5])
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Looping sums upward, which reuses items.
- Not rejecting an odd total.
