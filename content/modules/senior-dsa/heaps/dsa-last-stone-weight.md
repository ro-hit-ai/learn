# Last stone weight

**Difficulty:** Easy · about 20 minutes

Repeatedly smash the two heaviest stones: equal weights both vanish, otherwise the difference remains. Return the last weight, or `0`.

## Examples

```js
lastStoneWeight([2, 7, 4, 1, 8, 1])
// → 1
lastStoneWeight([3])
// → 3
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Re-sorting after every smash.
- Pushing a zero-weight stone back.
