# Reverse a linked list

**Difficulty:** Easy · about 20 minutes

Reverse the list starting at `head` and return the new head. Nodes look like `{ val, next }`; `fromArray` and `toArray` are provided.

## Examples

```js
toArray(reverseList(fromArray([1, 2, 3, 4, 5])))
// → [5, 4, 3, 2, 1]
toArray(reverseList(fromArray([])))
// → []
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Losing the rest of the list by overwriting next first.
- Returning the old head.
