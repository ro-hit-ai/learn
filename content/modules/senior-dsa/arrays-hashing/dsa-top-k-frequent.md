# Top K frequent values

**Difficulty:** Medium · about 35 minutes

Return the `k` most frequent values of `nums`, in any order. The answer is guaranteed to be unique. Aim for better than `O(n log n)`.

## Examples

```js
topKFrequent([1, 1, 1, 2, 2, 3], 2)
// → [1, 2]
topKFrequent([7], 1)
// → [7]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Sorting all values when a bucket or heap would do.
- Returning counts instead of values.
