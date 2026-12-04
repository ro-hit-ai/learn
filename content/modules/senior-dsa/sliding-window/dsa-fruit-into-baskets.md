# Fruit into baskets

**Difficulty:** Medium · about 35 minutes

`fruits[i]` is the type of fruit on tree `i`. You walk along consecutive trees with two baskets, each holding one type. Return the most fruit you can collect (the longest subarray with at most two distinct values).

## Examples

```js
totalFruit([1, 2, 1])
// → 3
totalFruit([0, 1, 2, 2])
// → 3
totalFruit([1, 2, 3, 2, 2])
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Leaving zero counts in the map so its size stays too big.
- Resetting the window to the new tree only.
