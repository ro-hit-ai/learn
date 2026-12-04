# Permutations

**Difficulty:** Medium · about 35 minutes

`nums` has distinct values. Return every ordering, in any order.

## Examples

```js
permute([1, 2, 3])
// → [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
permute([1])
// → [[1]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Not unmarking after recursion.
- Starting the loop from the current index as for subsets.
