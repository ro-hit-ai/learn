# First missing positive

**Difficulty:** Hard · STRETCH · about 50 minutes

Return the smallest positive integer that is not in `nums`. Required: `O(n)` time and constant extra space (you may modify the array).

## Examples

```js
firstMissingPositive([1, 2, 0])
// → 3
firstMissingPositive([3, 4, -1, 1])
// → 2
firstMissingPositive([7, 8, 9])
// → 1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Looping while nums[i] differs from i + 1, which never ends on duplicates.
- Writing the swap in one destructuring that re-reads nums[i] after it changed.
