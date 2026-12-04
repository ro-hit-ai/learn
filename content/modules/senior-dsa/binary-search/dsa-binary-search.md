# Binary search

**Difficulty:** Easy · about 20 minutes

`nums` is sorted ascending with distinct values. Return the index of `target`, or `-1`.

## Examples

```js
search([-1, 0, 3, 5, 9, 12], 9)
// → 4
search([-1, 0, 3, 5, 9, 12], 2)
// → -1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using lo < hi with inclusive bounds and missing the last candidate.
- Setting lo = mid, which can loop forever.
