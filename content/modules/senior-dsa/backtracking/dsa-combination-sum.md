# Combination sum

**Difficulty:** Medium · about 35 minutes

`candidates` are distinct positive integers, each usable **any number of times**. Return all distinct combinations summing to `target`, in any order.

## Examples

```js
combinationSum([2, 3, 6, 7], 7)
// → [[2, 2, 3], [7]]
combinationSum([2], 1)
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Restarting from index 0, which produces reordered duplicates.
- Advancing the index and losing reuse.
