# Maximum XOR of two numbers

**Difficulty:** Medium · about 35 minutes

`nums` holds non-negative integers below `2^31`. Return the largest `a ^ b` over any two elements (the same element twice gives `0`). Required: better than quadratic.

## Examples

```js
findMaximumXOR([3, 10, 5, 25, 2, 8])
// → 28
findMaximumXOR([0])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing every pair.
- Walking from the lowest bit.
- Overflowing into the sign bit.
