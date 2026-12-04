# Sort colors

**Difficulty:** Medium · about 35 minutes

`nums` contains only 0, 1 and 2. Sort it **in place** in one pass, without calling `sort`, and return it.

## Examples

```js
sortColors([2, 0, 2, 1, 1, 0])
// → [0, 0, 1, 1, 2, 2]
sortColors([2, 0, 1])
// → [0, 1, 2]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Advancing mid after swapping in a value from the high end.
- Stopping at mid < high and leaving the last element unchecked.
