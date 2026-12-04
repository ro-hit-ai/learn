# Merge K sorted lists

**Difficulty:** Hard · STRETCH · about 50 minutes

`lists` is an array of ascending linked lists. Merge them into one ascending list. Aim for `O(N log k)` for `N` total nodes.

## Examples

```js
toArray(mergeKLists([fromArray([1, 4, 5]), fromArray([1, 3, 4]), fromArray([2, 6])]))
// → [1, 1, 2, 3, 4, 4, 5, 6]
mergeKLists([])
// → null
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Accumulating into one list, which is O(N·k).
- Not handling an empty input array.
