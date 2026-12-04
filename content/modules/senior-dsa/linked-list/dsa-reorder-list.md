# Reorder list

**Difficulty:** Medium · about 35 minutes

Rearrange `L0 → L1 → … → Ln` into `L0 → Ln → L1 → Ln-1 → …` by relinking nodes, and return the head.

## Examples

```js
toArray(reorderList(fromArray([1, 2, 3, 4])))
// → [1, 4, 2, 3]
toArray(reorderList(fromArray([1, 2, 3, 4, 5])))
// → [1, 5, 2, 4, 3]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Not cutting at the middle, which creates a cycle.
- Losing next pointers while weaving.
