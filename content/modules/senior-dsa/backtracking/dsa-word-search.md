# Word search

**Difficulty:** Medium · about 35 minutes

`board` is a grid of letters. Return `true` if `word` can be traced through horizontally or vertically adjacent cells, using each cell at most once.

## Examples

```js
exist(board, 'ABCCED')
// → true
exist(board, 'SEE')
// → true
exist(board, 'ABCB')
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Leaving cells marked after a failed branch.
- Using a global visited set that is never cleared.
