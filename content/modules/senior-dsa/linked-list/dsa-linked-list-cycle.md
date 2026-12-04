# Detect a cycle

**Difficulty:** Easy · about 20 minutes

Return `true` if following `next` from `head` ever revisits a node. Aim for constant space. `makeList(values, pos)` builds a list whose tail links back to index `pos` (`-1` for none).

## Examples

```js
hasCycle(makeList([3, 2, 0, -4], 1))
// → true
hasCycle(makeList([1, 2]))
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing values instead of nodes.
- Reading fast.next.next without checking fast.next.
