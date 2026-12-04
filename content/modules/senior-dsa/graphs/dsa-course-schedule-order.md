# Course schedule: find an order

**Difficulty:** Medium · about 35 minutes

As above, but return **an order** in which to take all `n` courses, or `[]` if impossible. Any valid order is accepted.

## Examples

```js
check(2, [[1, 0]])
// → true
check(4, [[1, 0], [2, 0], [3, 1], [3, 2]])
// → true
findOrder(2, [[0, 1], [1, 0]])
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Returning a partial order when there is a cycle.
- Forgetting courses that appear in no pair.
