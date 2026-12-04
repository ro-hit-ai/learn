# Pacific Atlantic water flow

**Difficulty:** Medium · about 35 minutes

`heights` is a grid. The Pacific touches the top and left edges, the Atlantic the bottom and right. Water flows to a neighbour of **equal or lower** height. Return all cells `[r, c]` whose water can reach both oceans, in any order.

## Examples

```js
pacificAtlantic([[1, 2, 2, 3, 5], [3, 2, 3, 4, 4], [2, 4, 5, 3, 1], [6, 7, 1, 4, 5], [5, 1, 1, 2, 4]])
// → [[0, 4], [1, 3], [1, 4], [2, 2], [3, 0], [3, 1], [4, 0]]
pacificAtlantic([[1]])
// → [[0, 0]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using the downhill condition in the reverse search.
- Forgetting that equal heights flow.
