# Longest repeating character replacement

**Difficulty:** Medium · about 35 minutes

`s` has uppercase letters. You may change at most `k` characters. Return the length of the longest substring that can be made of one repeated letter.

## Examples

```js
characterReplacement('ABAB', 2)
// → 4
characterReplacement('AABABBA', 1)
// → 4
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Choosing the target letter before scanning.
- Shrinking when exactly k changes are needed.
