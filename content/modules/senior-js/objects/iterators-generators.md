# Iterators and generators

## 5-minute revision card

**Key rules**

- Iterable: has `[Symbol.iterator]()`. Iterator: has `next()` returning `{ value, done }`.
- Calling a generator function runs nothing until `next()`.
- `yield*` delegates to another iterable.
- Generators are single-use.
- Lazy pipelines do only the work that is consumed.

**3 gotchas**

- Spreading an infinite generator never ends.
- The argument of the first `next()` is ignored.
- `for...of` ignores a generator's return value.

**3 interview one-liners**

- *Iterable vs iterator?* An iterable produces iterators; an iterator produces values.
- *What does yield do?* Pauses the function and hands out a value, keeping local state.
- *Why lazy evaluation?* Constant memory and early exit on large or infinite sequences.

---

**Track:** Senior · **Level:** CORE. Spread, destructuring, `for...of`, `Map` and async streams all rest on these protocols.

## Mental model

A generator is a **bookmarked recipe**. You cook until the next `yield`, serve that dish, put the bookmark in, and wait. Nothing further happens until someone asks for more.

## The protocols

```js
const range = {
  from: 1,
  to: 3,
  [Symbol.iterator]() {
    let current = this.from;
    const end = this.to;
    return {
      next: () => (current <= end ? { value: current++, done: false } : { value: undefined, done: true }),
      [Symbol.iterator]() { return this; },
    };
  },
};
console.log([...range]);          // -> [ 1, 2, 3 ]
const [first, second] = range;
console.log(first, second);       // -> 1 2
```

## Generators

```js
function* steps() {
  console.log('start');
  yield 1;
  yield* [2, 3];
  return 'end';
}
const it = steps();
console.log('created');
console.log(it.next().value);     // 1
console.log([...it]);
// output:
//   created
//   start
//   1
//   [ 2, 3 ]
```

## Two-way communication

```js
function* adder() {
  let total = 0;
  while (true) total += yield total;
}
const g = adder();
console.log(g.next(100).value);   // -> 0
console.log(g.next(5).value);     // -> 5
console.log(g.next(7).value);     // -> 12
```

## Lazy pipelines

```js
function* naturals() { let n = 1; while (true) yield n++; }
function* filter(src, test) { for (const v of src) if (test(v)) yield v; }
function* take(src, count) {
  if (count <= 0) return;
  for (const v of src) { yield v; if (--count === 0) return; }
}
console.log([...take(filter(naturals(), (n) => n % 3 === 0), 3)]); // -> [ 3, 6, 9 ]
```

Leaving a `for...of` early calls the iterator's `return()`, so `finally` blocks run: use it to release resources.

## Common mistakes

- - Reusing an exhausted generator.
- - Checking `count === 0` after pulling one value too many from the source.
- - Spreading infinite sequences.
- - Expecting `return` values in `for...of`.
- - Forgetting cleanup in `finally`.

## Interview questions

**1. Explain the iteration protocols.**
An iterable has a Symbol.iterator method returning an iterator; an iterator has next returning objects with value and done. for...of, spread and destructuring use them.

**2. What makes generators useful?**
Pausable functions that keep state, which makes custom iteration, lazy pipelines and state machines short to write.

**3. What happens when you break out of a for...of over a generator?**
return is called on it, so pending finally blocks run and it is closed.

**4. How were generators related to async/await?**
async/await behaves like a generator driven by promises: pause at each await and resume with the result.

**5. When would you avoid generators?**
For small eager transformations where array methods are clearer, or hot paths where their overhead matters.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
function* g() {
  try {
    yield 1;
    yield 2;
  } finally {
    console.log('closed');
  }
}
for (const v of g()) {
  console.log(v);
  break;
}
console.log('after');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
closed
after
```

`break` calls the generator's `return()`, which runs the `finally` block before the loop finishes.
