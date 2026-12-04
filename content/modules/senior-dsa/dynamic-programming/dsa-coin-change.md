# Coin change

**Difficulty:** Medium · about 35 minutes

With unlimited coins of the given values, return the fewest coins making `amount`, or `-1`.

## Examples

```js
coinChange([1, 2, 5], 11)
// → 3
coinChange([2], 3)
// → -1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Taking the largest coin greedily.
- Initialising unreachable amounts to 0.
