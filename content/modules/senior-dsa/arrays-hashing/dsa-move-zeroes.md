# Move zeroes

**Difficulty:** Easy · about 20 minutes

Move every `0` in `nums` to the end, keeping the order of the other values. Change the array **in place** and return the same array.

## Examples

```js
moveZeroes([0, 1, 0, 3, 12])
// → [1, 3, 12, 0, 0]
moveZeroes([0])
// → [0]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Calling splice and push inside the loop, which skips elements and is quadratic.
- Returning a new array instead of changing the input.
