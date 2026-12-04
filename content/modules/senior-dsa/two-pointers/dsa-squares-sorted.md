# Squares of a sorted array

**Difficulty:** Easy · about 20 minutes

`nums` is sorted ascending and may contain negatives. Return the squares, sorted ascending, in `O(n)`.

## Examples

```js
sortedSquares([-4, -1, 0, 3, 10])
// → [0, 1, 9, 16, 100]
sortedSquares([-7, -3, 2, 3, 11])
// → [4, 9, 9, 49, 121]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Squaring then sorting without a numeric comparator.
- Filling from the front, where the smallest square is somewhere in the middle.
