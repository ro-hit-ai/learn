# Minimum window substring

**Difficulty:** Hard · STRETCH · about 50 minutes

Return the shortest substring of `s` containing every character of `t` (with multiplicity), or `''` if none. If several are shortest, return the leftmost.

## Examples

```js
minWindow('ADOBECODEBANC', 'ABC')
// → 'BANC'
minWindow('a', 'a')
// → 'a'
minWindow('a', 'aa')
// → ''
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Ignoring multiplicity of characters in t.
- Slicing inside the loop on every step.
- Counting surplus characters as satisfying needs.
