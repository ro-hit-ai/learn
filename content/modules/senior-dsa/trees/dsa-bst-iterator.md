# Binary search tree iterator

**Difficulty:** Medium · about 35 minutes

Implement `class BSTIterator` with `next()` returning the next smallest value and `hasNext()`. Use `O(h)` memory: do not collect all values in the constructor.

## Examples

```js
drain(new BSTIterator(buildTree([7, 3, 15, null, null, 9, 20])))
// → [3, 7, 9, 15, 20]
drain(new BSTIterator(null))
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Flattening the tree up front.
- Forgetting to push the left spine of the right child.
