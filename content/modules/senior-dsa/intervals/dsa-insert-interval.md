# Insert interval

**Difficulty:** Medium · about 35 minutes

`intervals` is sorted by start and non-overlapping. Insert `added`, merging as needed, and return the new list. Aim for `O(n)`.

## Examples

```js
insertInterval([[1, 3], [6, 9]], [2, 5])
// → [[1, 5], [6, 9]]
insertInterval([[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8])
// → [[1, 2], [3, 10], [12, 16]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Re-sorting everything, wasting the sorted input.
- Using < where touching intervals should merge.
