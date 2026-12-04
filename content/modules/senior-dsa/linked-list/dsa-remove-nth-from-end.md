# Remove the Nth node from the end

**Difficulty:** Medium · about 35 minutes

Remove the `n`-th node counting from the end (`1` is the last) and return the head. `n` is valid.

## Examples

```js
toArray(removeNthFromEnd(fromArray([1, 2, 3, 4, 5]), 2))
// → [1, 2, 3, 5]
toArray(removeNthFromEnd(fromArray([1]), 1))
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Stopping the trail on the node to remove instead of before it.
- Failing when the head is removed.
