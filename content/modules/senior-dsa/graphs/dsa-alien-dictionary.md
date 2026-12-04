# Alien dictionary

**Difficulty:** Hard · STRETCH · about 50 minutes

`words` is sorted by the rules of an unknown alphabet of lowercase letters. Return a string containing every letter used, once, in an order consistent with the list, or `''` if no order is possible. Any valid order is accepted.

## Examples

```js
alienOrder(['z', 'x'])
// → 'zx'
check(['wrt', 'wrf', 'er', 'ett', 'rftt'])
// → true
alienOrder(['z', 'x', 'z'])
// → ''
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Deriving edges from letters after the first difference.
- Missing letters that have no constraints.
- Counting the same edge twice in the in-degrees.
