# Rotate array

**Difficulty:** Medium · about 35 minutes

Rotate `nums` to the right by `k` steps **in place** using constant extra space, and return the same array. `k` may exceed the length.

## Examples

```js
rotate([1, 2, 3, 4, 5, 6, 7], 3)
// → [5, 6, 7, 1, 2, 3, 4]
rotate([-1, -100], 3)
// → [-100, -1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Forgetting k modulo the length.
- Using unshift k times, which is quadratic.
