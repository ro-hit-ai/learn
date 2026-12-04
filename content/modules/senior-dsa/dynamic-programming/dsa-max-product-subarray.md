# Maximum product subarray

**Difficulty:** Medium · about 35 minutes

Return the largest product of a non-empty contiguous subarray. (Return `0`, not `-0`.)

## Examples

```js
maxProduct([2, 3, -2, 4])
// → 6
maxProduct([-2, 0, -1])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Tracking only the maximum.
- Updating the maximum before using its old value for the minimum.
