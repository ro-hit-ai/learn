# Add and search words

**Difficulty:** Medium · about 35 minutes

Implement `class WordDictionary` with `addWord(word)` and `search(pattern)`, where `.` matches any single letter.

```js
const d = new WordDictionary();
d.addWord('bad'); d.addWord('dad');
d.search('.ad');  // → true
d.search('b..');  // → true
d.search('pad');  // → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Returning true at the end of the pattern without checking the end flag.
- Matching a dot against nothing.
