# Curry and partial application

## 5-minute revision card

**Key rules**

- Collect arguments until the arity is reached.
- Each partial call must be independent.
- `fn.length` stops at the first default or rest parameter.
- Preserve `this` on the final call.

**3 gotchas**

- Sharing one arguments array between partials corrupts them.
- Variadic functions need an explicit arity.
- A placeholder must be replaced, not counted.

**3 interview one-liners**

- *What is currying?* Turning an n-argument function into a chain of calls that gathers them.
- *Partial application?* Fixing some arguments now and the rest later.
- *Why pass arity?* Because fn.length can be misleading.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **form filled in over several visits**. Each visit adds boxes; the office processes it only once every required box is filled. Handing someone a half-filled copy must not change yours.

## Basic shape

```js
function curry(fn, arity = fn.length) {
  return function next(...args) {
    if (args.length >= arity) return fn.apply(this, args);
    return (...more) => next.apply(this, [...args, ...more]);
  };
}
const add = curry((a, b, c) => a + b + c);
console.log(add(1)(2)(3), add(1, 2)(3), add(1)(2, 3));   // -> 6 6 6
const add10 = add(10);
console.log(add10(1)(1), add10(2)(2));                   // -> 12 14
```

## length pitfalls

```js
console.log(((a, b = 1, c) => 0).length);   // -> 1
console.log(((...args) => 0).length);       // -> 0
```

## Placeholders

A unique symbol marks a gap. On each call, fill gaps from left to right, then append the rest. The call is ready when the first `arity` slots contain no placeholder.

## Common mistakes

- - Mutating the collected array.
- - Using `fn.length` with defaults or rest.
- - Losing `this`.
- - Counting placeholders as supplied arguments.
- - Currying everything until call sites are unreadable.

## Interview questions

**1. Implement curry.**
Return a function that, once it has at least arity arguments, calls the original; otherwise returns a new function remembering a copy of the arguments so far.

**2. Currying vs bind?**
bind fixes this and some arguments once; currying lets arguments arrive over any number of calls.

**3. How handle variadic functions?**
Require an explicit arity, or use a terminating empty call.

**4. Why must partials be independent?**
They may be reused; shared state would leak between callers.

**5. Where is it useful?**
Configuration then data, such as event handler factories and composable pipelines.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const curry = (fn) => function next(...a) {
  return a.length >= fn.length ? fn(...a) : (...b) => next(...a, ...b);
};
const f = curry((x, y) => x + y);
console.log(f('a')('b'));
console.log(typeof f());
console.log(f(1, 2, 3));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
ab
function
3
```

`f()` supplies nothing so it returns another function. Extra arguments are passed through and ignored by the two-parameter function.
