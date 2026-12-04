# Maximum area of an island

**Difficulty:** Medium · about 35 minutes

`grid` holds `1` (land) and `0` (water). Return the number of cells in the largest island, or `0`.

## Examples

```js
maxAreaOfIsland([[0, 0, 1, 0], [1, 1, 1, 0], [0, 0, 0, 1]])
// → 4
maxAreaOfIsland([[0, 0]])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Counting a cell twice because it was marked on removal.
- Keying visited cells with a string that collides, such as r + c.
