# Find where a cycle starts

**Difficulty:** Medium · about 35 minutes

Return the **node** where the cycle begins, or `null`. Aim for constant space.

## Examples

```js
detectCycle(makeList([3, 2, 0, -4], 1))?.val
// → 2
detectCycle(makeList([1, 2]))
// → null
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Returning the meeting node as the start.
- Moving the second pointer two steps in phase two.
