# Trapping rain water

**Difficulty:** Hard · STRETCH · about 50 minutes

`heights` is an elevation map with bars of width 1. Return how much water it holds after rain.

## Examples

```js
trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1])
// → 6
trap([4, 2, 0, 3, 2, 5])
// → 9
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Scanning for both maxima at every position, which is quadratic.
- Adding negative water by subtracting before updating the maximum.
