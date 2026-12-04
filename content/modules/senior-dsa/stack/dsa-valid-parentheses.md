# Valid parentheses

**Difficulty:** Easy · about 20 minutes

`s` contains only `()[]{}`. Return `true` if every bracket is closed by the same type in the correct order.

## Examples

```js
isValid('()[]{}')
// → true
isValid('(]')
// → false
isValid('{[()]}')
// → true
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Forgetting to check that the stack is empty at the end.
- Only counting brackets, which accepts "([)]".
