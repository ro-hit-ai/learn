# Remove duplicates from sorted array

**Difficulty:** Easy · about 20 minutes

`nums` is sorted. Move the distinct values to the front **in place** and return how many there are.

## Examples

```js
(() => { const a = [1, 1, 2]; const k = removeDuplicates(a); return a.slice(0, k); })()
// → [1, 2]
removeDuplicates([0, 0, 1, 1, 1, 2, 2, 3, 3, 4])
// → 5
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Splicing while iterating.
- Building a new array and leaving the input unchanged.
