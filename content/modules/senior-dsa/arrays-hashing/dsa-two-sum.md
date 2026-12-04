# Two sum

**Difficulty:** Easy · about 20 minutes

Given an array `nums` and a number `target`, return the indices `[i, j]` (with `i < j`) of two different elements that add up to `target`. Exactly one pair exists, or return `null` if there is none.

## Examples

```js
twoSum([2, 7, 11, 15], 9)
// → [0, 1]
twoSum([3, 3], 6)
// → [0, 1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Inserting before checking, so an element pairs with itself.
- Testing the stored index for truthiness, which loses index 0.
- Sorting, which destroys the original indices.
