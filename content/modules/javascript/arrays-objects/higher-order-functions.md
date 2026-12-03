# Higher-order functions: map, filter and reduce

A **higher-order function** is a function that takes a function as an argument or returns one.
Array methods like `map`, `filter` and `reduce` are higher-order functions, and they replace most `for` loops you'd write.

## Mental model

Think of an array as a **conveyor belt** of items, and these methods as **machines** you line up along it:

- `filter` is a **sieve**: it keeps items that pass your test.
- `map` is a **stamping press**: it turns every item into a new item.
- `reduce` is a **blender**: it combines all items into one result.

You don't tell the machine *how* to walk the belt (no index counters). You only hand it a small function saying
*what to do with one item*. That's the shift from imperative ("loop, push, increment") to declarative ("keep the adults").

## Writing your own higher-order function

```js
function repeat(times, action) {
  for (let i = 0; i < times; i++) action(i);
}
repeat(3, (i) => console.log('Hello', i));
```

`action` is a **callback**. The higher-order function decides *when* to call it; you decide *what* it does.

## map: transform every item

```js
const prices = [100, 250, 40];
const withTax = prices.map((p) => p * 1.18);     // [118, 295, 47.2]

const users = [{ name: 'Asha', age: 24 }, { name: 'Ravi', age: 17 }];
const names = users.map((u) => u.name);          // ['Asha', 'Ravi']
```

`map` always returns a **new array of the same length**. The original is untouched.

## filter: keep some items

```js
const adults = users.filter((u) => u.age >= 18);   // [{ name: 'Asha', age: 24 }]
const evens = [1, 2, 3, 4].filter((n) => n % 2 === 0);  // [2, 4]
```

The callback returns `true` (keep) or `false` (drop).

## reduce: combine into one value

```js
const total = prices.reduce((sum, p) => sum + p, 0);   // 390
//                           ^acc ^item          ^starting value
```

On each step `reduce` passes the **accumulator** (the result so far) and the current item; whatever you return becomes the next accumulator.

```js
// Count words: reduce into an object
const words = ['a', 'b', 'a'];
const counts = words.reduce((acc, w) => {
  acc[w] = (acc[w] ?? 0) + 1;
  return acc;
}, {});
// { a: 2, b: 1 }
```

## Chaining

```js
const totalForAdults = users
  .filter((u) => u.age >= 18)
  .map((u) => u.age)
  .reduce((sum, age) => sum + age, 0);
```

Read it top to bottom like a sentence: keep adults, take their ages, add them up.

## More methods you'll use every day

| Method | Returns |
|---|---|
| `find(fn)` | the first matching item, or `undefined` |
| `findIndex(fn)` | its index, or `-1` |
| `some(fn)` | `true` if **any** item matches |
| `every(fn)` | `true` if **all** items match |
| `forEach(fn)` | nothing (`undefined`); just runs the function for side effects |
| `sort(compareFn)` | sorts **in place** (mutates!); use `[...arr].sort(...)` or `toSorted` |

Sorting numbers needs a compare function: `[10, 9, 1].sort()` gives `[1, 10, 9]` (string order).
Use `.sort((a, b) => a - b)`.

## Common mistakes

- **Forgetting to `return`** inside a callback with braces: `arr.map((x) => { x * 2 })` gives `[undefined, ...]`.
- **Using `map` for side effects** (just logging). Use `forEach`; `map` is for building a new array.
- **Leaving out the starting value of `reduce`.** It then uses the first item, and throws on an empty array.
- **Forgetting to return the accumulator** in `reduce`.
- **Sorting numbers without a compare function**, and forgetting that `sort` mutates.
- **Expecting `forEach` to return something** or to support `break`.

## Interview questions

**1. What is a higher-order function?**
A function that takes another function as an argument or returns a function, like `map` or `setTimeout`.

**2. What is the difference between `map` and `forEach`?**
`map` returns a new array built from the callback's return values; `forEach` returns `undefined` and is only for side effects.

**3. How does `reduce` work?**
It calls the callback with an accumulator and each item, using the return value as the next accumulator, and returns the final accumulator. The second argument is the initial value.

**4. Implement `map` using `reduce`.**
`arr.reduce((acc, x, i) => { acc.push(fn(x, i)); return acc; }, [])`.

**5. What is the difference between `find` and `filter`?**
`find` returns the first matching item (or `undefined`); `filter` returns an array of all matches.

## Key points

- Higher-order functions take or return functions; the function you pass is a callback.
- `map` transforms, `filter` selects, `reduce` combines.
- They return new values and don't change the original array (except `sort`).
- Always `return` from callbacks with braces; always give `reduce` a starting value.
- Chain them to describe *what* you want, not *how* to loop.
