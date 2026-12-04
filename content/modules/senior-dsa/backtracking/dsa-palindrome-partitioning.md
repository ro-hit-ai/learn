# Palindrome partitioning

**Difficulty:** Medium · about 35 minutes

Split `s` into pieces that are all palindromes. Return every way, in any order.

## Examples

```js
partition('aab')
// → [['a', 'a', 'b'], ['aa', 'b']]
partition('a')
// → [['a']]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Checking palindromes only after the whole split.
- Using the wrong slice end.
