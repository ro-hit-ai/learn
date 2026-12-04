# Three sum

**Difficulty:** Medium · about 35 minutes

Return all **distinct** triples of values from `nums` (taken at different indices) that sum to zero. Order of triples and inside a triple does not matter.

## Examples

```js
threeSum([-1, 0, 1, 2, -1, -4])
// → [[-1, -1, 2], [-1, 0, 1]]
threeSum([0, 0, 0, 0])
// → [[0, 0, 0]]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Removing duplicates afterwards with string sets instead of skipping them.
- Skipping the anchor before its first use.
- Sorting without a numeric comparator.
