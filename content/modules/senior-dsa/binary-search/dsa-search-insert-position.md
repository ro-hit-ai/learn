# Search insert position

**Difficulty:** Easy · about 20 minutes

`nums` is sorted with distinct values. Return the index of `target`, or the index where it should be inserted.

## Examples

```js
searchInsert([1, 3, 5, 6], 5)
// → 2
searchInsert([1, 3, 5, 6], 2)
// → 1
searchInsert([1, 3, 5, 6], 7)
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Setting hi to length - 1 and never returning length.
- Using indexOf plus a linear scan.
