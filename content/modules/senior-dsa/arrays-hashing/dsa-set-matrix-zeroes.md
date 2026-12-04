# Set matrix zeroes

**Difficulty:** Medium · about 35 minutes

If a cell is `0`, set its whole row and column to `0`. Work in place and return the same matrix. Challenge: constant extra space.

## Examples

```js
setZeroes([[1, 1, 1], [1, 0, 1], [1, 1, 1]])
// → [[1, 0, 1], [0, 0, 0], [1, 0, 1]]
setZeroes([[0, 1, 2], [3, 4, 5]])
// → [[0, 0, 0], [0, 4, 5]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Writing zeros during the first scan, which spreads everywhere.
- In the constant-space version, overwriting the markers before using them.
