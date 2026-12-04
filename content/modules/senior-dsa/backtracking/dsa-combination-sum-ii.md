# Combination sum II

**Difficulty:** Medium · about 35 minutes

`candidates` may repeat, and **each element** may be used at most once. Return all distinct combinations summing to `target`, in any order.

## Examples

```js
combinationSum2([10, 1, 2, 7, 6, 1, 5], 8)
// → [[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]]
combinationSum2([2, 5, 2, 1, 2], 5)
// → [[1, 2, 2], [5]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Reusing the same element.
- Deduplicating with strings at the end, which does too much work.
