# Letter combinations of a phone number

**Difficulty:** Medium · about 35 minutes

`digits` contains `2-9`. Using phone keypad letters, return all strings the digits could spell, in any order. Empty input gives `[]`.

## Examples

```js
letterCombinations('23')
// → ['ad', 'ae', 'af', 'bd', 'be', 'bf', 'cd', 'ce', 'cf']
letterCombinations('')
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Returning [""] for empty input.
- Forgetting that 7 and 9 have four letters.
