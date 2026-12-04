# Rotting oranges

**Difficulty:** Medium · about 35 minutes

Cells are `0` empty, `1` fresh orange, `2` rotten. Each minute, rot spreads to adjacent fresh oranges. Return the minutes until none are fresh, or `-1` if impossible.

## Examples

```js
orangesRotting([[2, 1, 1], [1, 1, 0], [0, 1, 1]])
// → 4
orangesRotting([[2, 1, 1], [0, 1, 1], [1, 0, 1]])
// → -1
orangesRotting([[0, 2]])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Running a separate search from each rotten orange.
- Counting an extra minute after the last orange rots.
