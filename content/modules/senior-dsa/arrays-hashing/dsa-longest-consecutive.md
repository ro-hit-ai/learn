# Longest consecutive sequence

**Difficulty:** Medium · about 35 minutes

Return the length of the longest run of consecutive integers that can be formed from the values of `nums` (order in the array does not matter). Aim for `O(n)`.

## Examples

```js
longestConsecutive([100, 4, 200, 1, 3, 2])
// → 4
longestConsecutive([0, 3, 7, 2, 5, 8, 4, 6, 0, 1])
// → 9
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Extending from every value, which becomes quadratic.
- Looping over the array instead of the set, repeating work on duplicates.
