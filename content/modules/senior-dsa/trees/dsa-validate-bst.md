# Validate a binary search tree

**Difficulty:** Medium · about 35 minutes

Return `true` if for every node all values in its left subtree are **strictly smaller** and all in its right subtree **strictly greater**.

## Examples

```js
isValidBST(buildTree([2, 1, 3]))
// → true
isValidBST(buildTree([5, 1, 4, null, null, 3, 6]))
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Checking only parent and child.
- Allowing equal values.
- Treating a bound of 0 as missing.
