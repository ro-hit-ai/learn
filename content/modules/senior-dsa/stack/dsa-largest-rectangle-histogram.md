# Largest rectangle in a histogram

**Difficulty:** Hard · STRETCH · about 50 minutes

`heights` are bars of width 1. Return the area of the largest rectangle that fits inside the histogram. Required: better than quadratic.

## Examples

```js
largestRectangleArea([2, 1, 5, 6, 2, 3])
// → 10
largestRectangleArea([2, 4])
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Computing the width from the popped index instead of the new top.
- Forgetting to flush the stack at the end.
