# Replace words with their roots

**Difficulty:** Medium · about 35 minutes

Given a list of `roots` and a `sentence`, replace each word that starts with a root by that root, using the **shortest** one.

## Examples

```js
replaceWords(['cat', 'bat', 'rat'], 'the cattle was rattled by the battery')
// → 'the cat was rat by the bat'
replaceWords(['a', 'aa'], 'aadsfasf absbs')
// → 'a a'
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Choosing the longest root.
- Nested loops over roots and words.
