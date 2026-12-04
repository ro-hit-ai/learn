# Implement a trie

**Difficulty:** Medium · about 35 minutes

Implement `class Trie` with `insert(word)`, `search(word)` (whole word) and `startsWith(prefix)`.

```js
const t = new Trie();
t.insert('apple');
t.search('apple');    // → true
t.search('app');      // → false
t.startsWith('app');  // → true
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Treating any existing path as a stored word.
- Using plain objects and colliding with inherited names.
