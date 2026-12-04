# Split array largest sum

**Difficulty:** Hard · STRETCH · about 50 minutes

Split `nums` (non-negative) into exactly `k` non-empty contiguous parts so that the largest part sum is as small as possible. Return that sum (`k <= nums.length`).

## Examples

```js
splitArray([7, 2, 5, 10, 8], 2)
// → 18
splitArray([1, 2, 3, 4, 5], 2)
// → 9
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Starting the search below the largest element.
- Requiring exactly k parts in the check.
