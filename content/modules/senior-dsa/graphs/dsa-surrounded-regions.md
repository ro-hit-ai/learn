# Surrounded regions

**Difficulty:** Medium · about 35 minutes

`board` holds `'X'` and `'O'`. Capture every region of `'O'` that does **not** touch the border by turning it into `'X'`. Modify the board and return it.

## Examples

```js
show(solve(g('XXXX', 'XOOX', 'XXOX', 'XOXX')))
// → ['XXXX', 'XXXX', 'XXXX', 'XOXX']
show(solve(g('X')))
// → ['X']
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Testing each region for border contact while already flipping it.
- Forgetting to restore the temporary mark.
