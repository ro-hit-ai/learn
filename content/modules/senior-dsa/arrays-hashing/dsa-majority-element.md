# Majority element

**Difficulty:** Easy · about 20 minutes

`nums` is non-empty and one value appears **more than half** the time. Return it. Aim for constant extra space.

## Examples

```js
majorityElement([3, 2, 3])
// → 3
majorityElement([2, 2, 1, 1, 1, 2, 2])
// → 2
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using the voting method when a majority is not guaranteed, without verifying.
- Changing the candidate while the balance is still positive.
