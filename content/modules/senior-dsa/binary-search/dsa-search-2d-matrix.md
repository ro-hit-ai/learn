# Search a 2D matrix

**Difficulty:** Medium · about 35 minutes

Each row is sorted and each row starts above the previous row's last value. Return `true` if `target` is present, in `O(log(rows × cols))`.

## Examples

```js
searchMatrix([[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 3)
// → true
searchMatrix([[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]], 13)
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Flattening the matrix, which already costs linear time.
- Dividing by the number of rows instead of columns.
