# Lowest common ancestor

**Difficulty:** Medium · about 35 minutes

`p` and `q` are two different nodes of the binary tree (not necessarily a search tree). Return the deepest node that has both as descendants; a node counts as its own descendant.

## Examples

```js
lcaOf(sample, 5, 1)
// → 3
lcaOf(sample, 5, 4)
// → 5
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using the BST ordering on a general tree.
- Comparing values when duplicates exist.
