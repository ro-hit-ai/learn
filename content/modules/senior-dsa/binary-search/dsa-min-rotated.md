# Minimum of a rotated sorted array

**Difficulty:** Medium · about 35 minutes

A non-empty sorted array of distinct values was rotated. Return its minimum in `O(log n)`.

## Examples

```js
findMin([3, 4, 5, 1, 2])
// → 1
findMin([11, 13, 15, 17])
// → 11
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing with the left end, which fails for an unrotated array.
- Discarding mid when it may be the answer.
