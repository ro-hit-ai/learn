# Word ladder

**Difficulty:** Hard · STRETCH · about 50 minutes

Change `begin` into `end` one letter at a time, where every intermediate word (and `end`) is in `words`. All words have equal length. Return the number of words in the shortest sequence, including both ends, or `0`.

## Examples

```js
ladderLength('hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log', 'cog'])
// → 5
ladderLength('hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log'])
// → 0
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing every pair of words.
- Using depth-first search, which does not give the shortest path.
- Forgetting that the count includes the first word.
