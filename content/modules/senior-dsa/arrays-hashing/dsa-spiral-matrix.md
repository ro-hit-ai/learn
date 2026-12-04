# Spiral matrix

**Difficulty:** Medium · about 35 minutes

Return all elements of the matrix in clockwise spiral order, starting at the top-left.

## Examples

```js
spiralOrder([[1, 2, 3], [4, 5, 6], [7, 8, 9]])
// → [1, 2, 3, 6, 9, 8, 7, 4, 5]
spiralOrder([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]])
// → [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Duplicating elements in the final single row or column.
- Modifying the matrix with shift, which surprises the caller.
