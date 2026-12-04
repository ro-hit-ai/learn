# Best time to buy and sell stock

**Difficulty:** Easy · about 20 minutes

`prices[i]` is the price on day `i`. Buy once and sell on a later day. Return the best profit, or `0` if none is possible.

## Examples

```js
maxProfit([7, 1, 5, 3, 6, 4])
// → 5
maxProfit([7, 6, 4, 3, 1])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Taking global maximum minus global minimum, ignoring order.
- Returning a negative profit.
