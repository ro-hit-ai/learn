# Queue using stacks

**Difficulty:** Easy · about 20 minutes

Implement `class MyQueue` with `push(x)`, `pop()`, `peek()` and `empty()` using only array `push` and `pop`. `pop` and `peek` return `undefined` when empty. Operations should be amortised constant time.

```js
const q = new MyQueue();
q.push(1); q.push(2);
q.peek();   // → 1
q.pop();    // → 1
q.empty();  // → false
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Pouring while the output still has items, which scrambles the order.
- Using shift, which the task rules out.
