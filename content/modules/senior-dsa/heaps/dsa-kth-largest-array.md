# Kth largest element in an array

**Difficulty:** Medium · about 35 minutes

Return the `k`-th largest element (counting duplicates). Do it without fully sorting.

## Examples

```js
findKthLargest([3, 2, 1, 5, 6, 4], 2)
// → 5
findKthLargest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4)
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Removing duplicates first.
- Quickselect with a fixed pivot on sorted input.
