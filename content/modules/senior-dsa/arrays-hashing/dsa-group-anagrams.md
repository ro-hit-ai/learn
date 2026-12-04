# Group anagrams

**Difficulty:** Medium · about 35 minutes

Group the words that are anagrams of each other. Groups, and words inside a group, may be returned in any order.

## Examples

```js
groupAnagrams(['eat', 'tea', 'tan', 'ate', 'nat', 'bat'])
// → [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]
groupAnagrams([''])
// → [['']]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using an array as a key, which compares by reference.
- Using a plain object, where words like "constructor" collide with inherited names.
