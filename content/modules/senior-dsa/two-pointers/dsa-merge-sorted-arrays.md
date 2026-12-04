# Merge two sorted arrays

**Difficulty:** Easy · about 20 minutes

Given two arrays sorted ascending, return a new sorted array with all elements. Do not call `sort`.

## Examples

```js
mergeSorted([1, 3, 5], [2, 4, 6])
// → [1, 2, 3, 4, 5, 6]
mergeSorted([], [0])
// → [0]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using shift, which can make it quadratic and destroys the input.
- Forgetting the leftover tail.
