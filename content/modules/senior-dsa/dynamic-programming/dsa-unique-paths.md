# Unique paths

**Difficulty:** Medium · about 35 minutes

A robot moves only right or down on an `m × n` grid. Return the number of paths from the top-left to the bottom-right.

## Examples

```js
uniquePaths(3, 7)
// → 28
uniquePaths(3, 2)
// → 3
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Exponential recursion without a cache.
- Initialising the first row with zeros.
