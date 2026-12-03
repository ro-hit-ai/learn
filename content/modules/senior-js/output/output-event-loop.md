# Predict the output: event loop

## 5-minute revision card

**Key rules**

- Write three columns: sync, microtasks, tasks.
- Promise executors are synchronous.
- Microtasks queued by microtasks run in the same drain.
- Timers with equal delay run in creation order.

**3 gotchas**

- `then` callbacks never run synchronously.
- Code before the first await is synchronous.
- A timer created inside a microtask goes behind earlier timers.

**3 interview one-liners**

- *What runs first?* All synchronous code.
- *Then?* Every microtask.
- *Then?* One task, followed by microtasks again.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Keep **three lists on paper**. Move items between them exactly as the rules say and the answer writes itself.

## Worked trace

```js
console.log('1');
setTimeout(() => console.log('2'), 0);
new Promise((resolve) => { console.log('3'); resolve(); }).then(() => {
  console.log('4');
  queueMicrotask(() => console.log('5'));
});
console.log('6');
// output:
//   1
//   3
//   6
//   4
//   5
//   2
```

| step | sync | microtasks | tasks |
|---|---|---|---|
| script | 1, 3, 6 | then-4 | timer-2 |
| drain | | 4 adds 5 | timer-2 |
| task | 2 | | |

## Common mistakes

- - Putting the executor in a queue.
- - Draining only one microtask.
- - Running timers before microtasks.
- - Forgetting that await splits functions.
- - Ignoring creation order of timers.

## Interview questions

**1. Is the promise executor synchronous?**
Yes, it runs immediately inside the constructor.

**2. When do then callbacks run?**
As microtasks after the current synchronous code.

**3. Two async functions with one await each: order of the second halves?**
In the order their awaits were reached.

**4. What if a then returns a promise?**
Adopting it takes extra microtask ticks, delaying the next callback.

**5. How would you verify an ordering claim?**
Run it, and explain the queues rather than memorising.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
async function one() {
  console.log('a');
  await null;
  console.log('b');
}
async function two() {
  console.log('c');
  await null;
  console.log('d');
}
one();
two();
console.log('e');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
a
c
e
b
d
```

Each function runs synchronously to its first await; the continuations resume in the order the awaits happened.
