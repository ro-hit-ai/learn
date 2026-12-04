# Search in a rotated sorted array

**Difficulty:** Medium · about 35 minutes

A sorted array of distinct values was rotated at an unknown point. Return the index of `target`, or `-1`, in `O(log n)`.

## Examples

```js
searchRotated([4, 5, 6, 7, 0, 1, 2], 0)
// → 4
searchRotated([4, 5, 6, 7, 0, 1, 2], 3)
// → -1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using < instead of <= when comparing lo with mid.
- Wrong inclusive bounds when testing the sorted half.
