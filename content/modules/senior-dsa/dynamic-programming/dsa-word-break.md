# Word break

**Difficulty:** Medium · about 35 minutes

Return `true` if `s` can be split entirely into words from `words`. Words may be reused.

## Examples

```js
wordBreak('applepenapple', ['apple', 'pen'])
// → true
wordBreak('catsandog', ['cats', 'dog', 'sand', 'and', 'cat'])
// → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Greedy matching.
- Recursion without memoisation.
