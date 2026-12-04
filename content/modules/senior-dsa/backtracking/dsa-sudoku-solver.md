# Sudoku solver

**Difficulty:** Hard · STRETCH · about 50 minutes

`board` is an array of 9 arrays of characters, `'.'` for empty. Fill it in place so every row, column and box contains `1-9`, and return it. The puzzle is solvable. `check` verifies your answer.

## Examples

```js
check(classic())
// → true
solveSudoku(classic())[0].join('')
// → '534678912'
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Not restoring the cell when backtracking.
- Returning nothing from the recursion, so it keeps searching after success.
- Rescanning rows and boxes for every test.
