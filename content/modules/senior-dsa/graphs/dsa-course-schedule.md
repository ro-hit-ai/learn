# Course schedule

**Difficulty:** Medium · about 35 minutes

There are `n` courses `0..n-1`. A pair `[a, b]` means you must take `b` before `a`. Return `true` if all courses can be finished.

## Examples

```js
canFinish(2, [[1, 0]])
// → true
canFinish(2, [[1, 0], [0, 1]])
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Reversing the direction of the pairs inconsistently.
- Treating any revisit in an undirected sense as a cycle.
