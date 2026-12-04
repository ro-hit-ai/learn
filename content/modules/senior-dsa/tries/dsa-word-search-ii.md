# Word search II

**Difficulty:** Hard · STRETCH · about 50 minutes

Return all words from `words` that can be traced in the letter grid through adjacent cells, each cell used once per word. Return each word once, in any order.

## Examples

```js
findWords(g('oaan', 'etae', 'ihkr', 'iflv'), ['oath', 'pea', 'eat', 'rain'])
// → ['oath', 'eat']
findWords(g('ab', 'cd'), ['abcb'])
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Reporting the same word several times.
- Not restoring cells.
- Running a separate word search per word.
