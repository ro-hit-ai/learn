# Number of islands

**Difficulty:** Medium · about 35 minutes

`grid` holds `'1'` (land) and `'0'` (water). Count the islands: groups of land connected horizontally or vertically.

## Examples

```js
numIslands(g('11110', '11010', '11000', '00000'))
// → 1
numIslands(g('11000', '11000', '00100', '00011'))
// → 3
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing with the number 1 when cells are strings.
- Counting cells instead of components.
- Marking visited too late and pushing duplicates.
