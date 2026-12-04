# Interval list intersections

**Difficulty:** Medium · about 35 minutes

`a` and `b` are lists of closed intervals, each sorted and non-overlapping. Return all intersections in order (a single shared point counts).

## Examples

```js
intervalIntersection([[0, 2], [5, 10], [13, 23], [24, 25]], [[1, 5], [8, 12], [15, 24], [25, 26]])
// → [[1, 2], [5, 5], [8, 10], [15, 23], [24, 24], [25, 25]]
intervalIntersection([[1, 3]], [])
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing every pair.
- Advancing both pointers at once.
- Excluding single-point intersections.
