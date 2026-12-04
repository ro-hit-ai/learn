# Add two numbers

**Difficulty:** Medium · about 35 minutes

Two non-empty lists hold the digits of non-negative integers, **least significant first**. Return their sum in the same form.

## Examples

```js
toArray(addTwoNumbers(fromArray([2, 4, 3]), fromArray([5, 6, 4])))
// → [7, 0, 8]
toArray(addTwoNumbers(fromArray([9, 9]), fromArray([1])))
// → [0, 0, 1]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Converting to numbers and losing precision.
- Dropping the final carry.
