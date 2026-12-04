# Flood fill

**Difficulty:** Easy · about 20 minutes

`image` is a grid of colours. Starting at `(sr, sc)`, repaint that cell and every cell connected to it (up, down, left, right) that has the **same original colour** with `color`. Return the grid.

## Examples

```js
floodFill([[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2)
// → [[2, 2, 2], [2, 2, 0], [2, 0, 1]]
floodFill([[0, 0]], 0, 0, 0)
// → [[0, 0]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Looping forever when the new colour equals the old.
- Indexing outside the grid.
- Using recursion on very large regions.
