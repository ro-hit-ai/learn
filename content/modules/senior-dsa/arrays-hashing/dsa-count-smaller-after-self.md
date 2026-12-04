# Count of smaller numbers after self

**Difficulty:** Hard · STRETCH · about 50 minutes

For each position, count how many elements to its **right** are strictly smaller. Return those counts. Required: better than quadratic.

## Examples

```js
countSmaller([5, 2, 6, 1])
// → [2, 1, 1, 0]
countSmaller([-1, -1])
// → [0, 0]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Keeping a sorted array with splice, which is quadratic in the worst case.
- Counting equal values as smaller.
- Indexing the Fenwick tree from 0.
