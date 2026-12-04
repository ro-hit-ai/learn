# Decode string

**Difficulty:** Medium · about 35 minutes

Decode strings of the form `k[text]`, meaning `text` repeated `k` times. Brackets can nest and `k` may have several digits. Other characters are letters.

## Examples

```js
decodeString('3[a]2[bc]')
// → 'aaabcbc'
decodeString('3[a2[c]]')
// → 'accaccacc'
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Reading only one digit of the count.
- Not resetting the count after pushing it.
