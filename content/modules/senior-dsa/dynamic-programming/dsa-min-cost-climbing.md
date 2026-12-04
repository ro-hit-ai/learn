# Minimum cost climbing stairs

**Difficulty:** Easy · about 20 minutes

`cost[i]` is paid when you leave step `i`. You may start on step 0 or 1 and move 1 or 2 steps. Return the minimum cost to get past the last step.

## Examples

```js
minCostClimbingStairs([10, 15, 20])
// → 15
minCostClimbingStairs([1, 100, 1, 1, 1, 100, 1, 1, 100, 1])
// → 6
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Stopping on the last step instead of beyond it.
- Greedily taking the cheaper next step.
