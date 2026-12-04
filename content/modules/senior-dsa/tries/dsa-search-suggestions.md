# Search suggestions

**Difficulty:** Medium · about 35 minutes

As the user types `searchWord` one letter at a time, return after each letter up to **three** products that start with what was typed, in lexicographic order.

## Examples

```js
suggestedProducts(['mobile', 'mouse', 'moneypot', 'monitor', 'mousepad'], 'mouse')
// → [['mobile', 'moneypot', 'monitor'], ['mobile', 'moneypot', 'monitor'], ['mouse', 'mousepad'], ['mouse', 'mousepad'], ['mouse', 'mousepad']]
suggestedProducts(['havana'], 'tat')
// → [[], [], []]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Filtering the whole list on every keystroke.
- Returning non-matching neighbours.
