# Next greater element

**Difficulty:** Easy · about 20 minutes

For each position, return the first **strictly greater** value to its right, or `-1`.

## Examples

```js
nextGreater([4, 5, 2, 25])
// → [5, 25, 25, -1]
nextGreater([13, 7, 6, 12])
// → [-1, 12, 12, -1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Scanning right from every position.
- Using <= and treating equal values as greater.
