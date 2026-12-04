# First and last position

**Difficulty:** Medium · about 35 minutes

`nums` is sorted ascending, possibly with repeats. Return `[first, last]` indices of `target`, or `[-1, -1]`. Required: `O(log n)`.

## Examples

```js
searchRange([5, 7, 7, 8, 8, 10], 8)
// → [3, 4]
searchRange([5, 7, 7, 8, 8, 10], 6)
// → [-1, -1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Expanding linearly from a found index.
- Not checking that the first position actually holds the target.
