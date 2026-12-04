# Boats to carry people

**Difficulty:** Medium · about 35 minutes

Each boat carries at most **two** people with combined weight at most `limit`. Every person weighs at most `limit`. Return the minimum number of boats.

## Examples

```js
numRescueBoats([1, 2], 3)
// → 1
numRescueBoats([3, 2, 2, 1], 3)
// → 3
numRescueBoats([3, 5, 3, 4], 5)
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Putting three people in one boat.
- Sorting without a numeric comparator.
- Counting the middle person twice.
