# Min stack

**Difficulty:** Medium · about 35 minutes

Implement `class MinStack` with `push(x)`, `pop()`, `top()` and `getMin()`, all in constant time. `pop` returns the removed value.

```js
const s = new MinStack();
s.push(-2); s.push(0); s.push(-3);
s.getMin();  // → -3
s.pop();
s.top();     // → 0
s.getMin();  // → -2
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Keeping a single minimum variable that cannot be restored after pop.
- Pushing to a separate minimum stack only on strictly smaller values, which breaks with duplicates.
