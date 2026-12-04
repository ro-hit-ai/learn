# Koko eating bananas

**Difficulty:** Medium · about 35 minutes

There are `piles` of bananas. Each hour you pick one pile and eat up to `k` from it. Return the smallest integer `k` that finishes everything within `h` hours (`h >= piles.length`).

## Examples

```js
minEatingSpeed([3, 6, 7, 11], 8)
// → 4
minEatingSpeed([30, 11, 23, 4, 20], 5)
// → 30
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Trying speeds one by one.
- Using floor instead of ceil for the hours of a pile.
- Spreading a huge array into Math.max.
