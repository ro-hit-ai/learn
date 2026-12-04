# Basic calculator

**Difficulty:** Hard · STRETCH · about 50 minutes

Evaluate a valid expression containing non-negative integers, `+`, `-`, parentheses and spaces. `-` may also be unary before a number or parenthesis. Do not use `eval` or `Function`.

## Examples

```js
calculate('1 + 1')
// → 2
calculate(' 2-1 + 2 ')
// → 3
calculate('(1+(4+5+2)-3)+(6+8)')
// → 23
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Forgetting the final number.
- Not resetting the sign inside a new group.
- Using recursion that overflows on deep nesting.
