# Burst balloons

**Difficulty:** Hard · STRETCH · about 50 minutes

Bursting balloon `i` earns `left × nums[i] × right`, using its current neighbours (a missing neighbour counts as 1). Return the most coins from bursting them all.

## Examples

```js
maxCoins([3, 1, 5, 8])
// → 167
maxCoins([1, 5])
// → 10
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Splitting on the first burst.
- Forgetting the padding ones.
- Filling ranges in the wrong order.
