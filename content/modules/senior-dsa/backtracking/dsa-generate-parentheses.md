# Generate parentheses

**Difficulty:** Medium · about 35 minutes

Return all well-formed strings of `n` pairs of parentheses, in any order.

## Examples

```js
generateParenthesis(3)
// → ['((()))', '(()())', '(())()', '()(())', '()()()']
generateParenthesis(1)
// → ['()']
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Generating all 2^(2n) strings and filtering.
- Allowing a closer without a matching opener.
