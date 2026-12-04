# Right side view

**Difficulty:** Medium · about 35 minutes

Standing to the right of the tree, return the values you can see from top to bottom (the last node of each level).

## Examples

```js
rightSideView(buildTree([1, 2, 3, null, 5, null, 4]))
// → [1, 3, 4]
rightSideView(buildTree([1, 2, 3, 4]))
// → [1, 3, 4]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Walking only the right pointers.
- Taking the first node instead of the last.
