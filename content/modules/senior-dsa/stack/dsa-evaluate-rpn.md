# Evaluate reverse Polish notation

**Difficulty:** Medium · about 35 minutes

`tokens` is a valid expression in postfix form with `+ - * /`. Division truncates toward zero. Return the result.

## Examples

```js
evalRPN(['2', '1', '+', '3', '*'])
// → 9
evalRPN(['4', '13', '5', '/', '+'])
// → 6
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Swapping the operands of subtraction or division.
- Using Math.floor for negative division.
- Detecting operators by the first character, which catches negative numbers.
