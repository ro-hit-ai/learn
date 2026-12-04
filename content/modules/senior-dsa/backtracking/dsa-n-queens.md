# N-Queens

**Difficulty:** Hard · STRETCH · about 50 minutes

Place `n` queens on an `n × n` board so none attack each other. Return all solutions, each as an array of row strings using `Q` and `.`, in any order.

## Examples

```js
solveNQueens(4)
// → [['.Q..', '...Q', 'Q...', '..Q.'], ['..Q.', 'Q...', '...Q', '.Q..']]
solveNQueens(1)
// → [['Q']]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Scanning the whole board to test safety.
- Forgetting to free a diagonal when backtracking.
