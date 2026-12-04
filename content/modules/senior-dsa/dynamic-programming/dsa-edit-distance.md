# Edit distance

**Difficulty:** Hard · STRETCH · about 50 minutes

Return the fewest insertions, deletions and substitutions turning `a` into `b`.

## Examples

```js
minDistance('horse', 'ros')
// → 3
minDistance('intention', 'execution')
// → 5
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Initialising the borders with zeros.
- Adding a cost when characters already match.
