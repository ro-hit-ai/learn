# Median from a data stream

**Difficulty:** Hard · STRETCH · about 50 minutes

Implement `class MedianFinder` with `addNum(x)` and `findMedian()`. Required: logarithmic insertion.

```js
const m = new MedianFinder();
m.addNum(1); m.addNum(2);
m.findMedian();  // → 1.5
m.addNum(3);
m.findMedian();  // → 2
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Letting the halves overlap in value.
- Letting the sizes drift apart.
- Inserting into a sorted array with splice, which is linear.
