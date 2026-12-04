# Copy a list with random pointers

**Difficulty:** Medium · about 35 minutes

Each node is `{ val, next, random }`, where `random` points to any node in the list or `null`. Return a **deep copy**: no node of the copy may be an original. `build(pairs)` makes a list from `[val, randomIndex]` pairs and `dump` reverses it.

## Examples

```js
dump(copyRandomList(build([[7, null], [13, 0], [11, 1]])))
// → [[7, null], [13, 0], [11, 1]]
copyRandomList(null)
// → null
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Pointing random at an original node.
- Keying the map by value instead of by node.
