# Subsets with duplicates

**Difficulty:** Medium · about 35 minutes

`nums` may repeat values. Return all **distinct** subsets, in any order.

## Examples

```js
subsetsWithDup([1, 2, 2])
// → [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]
subsetsWithDup([0])
// → [[], [0]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Skipping duplicates at every depth, which loses [2, 2].
- Generating all and removing repeats afterwards.
