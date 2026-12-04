# Kth largest element in a stream

**Difficulty:** Easy · about 20 minutes

Implement `class KthLargest`: the constructor takes `k` and an initial array; `add(value)` inserts a value and returns the `k`-th largest seen so far. At least `k` values exist whenever `add` returns.

```js
const s = new KthLargest(3, [4, 5, 8, 2]);
s.add(3);   // → 4
s.add(5);   // → 5
s.add(10);  // → 5
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Sorting the whole history on each call.
- Using a max-heap and having to pop k times.
