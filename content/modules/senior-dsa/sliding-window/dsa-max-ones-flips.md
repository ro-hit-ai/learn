# Max consecutive ones with K flips

**Difficulty:** Medium · about 35 minutes

`nums` contains only 0 and 1. You may flip at most `k` zeros. Return the longest run of ones you can get.

## Examples

```js
longestOnes([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2)
// → 6
longestOnes([0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], 3)
// → 10
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Mutating the array to simulate flips.
- Decrementing the zero count for ones leaving the window.
