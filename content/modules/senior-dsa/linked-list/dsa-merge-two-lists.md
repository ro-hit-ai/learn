# Merge two sorted lists

**Difficulty:** Easy · about 20 minutes

Merge two ascending linked lists into one ascending list by relinking their nodes, and return its head.

## Examples

```js
toArray(mergeTwoLists(fromArray([1, 2, 4]), fromArray([1, 3, 4])))
// → [1, 1, 2, 3, 4, 4]
toArray(mergeTwoLists(null, fromArray([0])))
// → [0]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Forgetting the remaining nodes.
- Special-casing the head and getting it wrong when one list is empty.
