# Product of array except self

**Difficulty:** Medium · about 35 minutes

Return an array where position `i` holds the product of every element except `nums[i]`. Do **not** use division. (Any `-0` in the result counts as wrong, so add `0` if needed.)

## Examples

```js
productExceptSelf([1, 2, 3, 4])
// → [24, 12, 8, 6]
productExceptSelf([0, 4, 5])
// → [20, 0, 0]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Dividing the total product, which breaks with zeros.
- Including the current element in its own prefix.
