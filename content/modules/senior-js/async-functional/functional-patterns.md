# Functional patterns

## 5-minute revision card

**Key rules**

- Pure: same input, same output, no outside effects.
- Push effects to the edges.
- Compose small functions with `pipe`.
- Immutable updates copy only the changed path.
- Prefer clarity over cleverness.

**3 gotchas**

- `sort`, `reverse` and `splice` mutate.
- Spread copies only one level.
- `map(parseInt)` passes the index as the radix.

**3 interview one-liners**

- *What is a pure function?* Deterministic and free of side effects.
- *What is structural sharing?* New containers along the changed path, everything else reused.
- *Currying vs partial application?* Currying takes arguments one stage at a time; partial application fixes some now.

---

**Track:** Senior · **Level:** CORE. React, reducers and testable backends all lean on these ideas.

## Mental model

Pure functions are **vending machines**: same coins, same snack, nothing else happens. Effects are the delivery trucks; keep them at the loading dock, not inside the machines.

## Composition

```js
const pipe = (...fns) => (x) => fns.reduce((acc, fn) => fn(acc), x);
const trim = (s) => s.trim();
const lower = (s) => s.toLowerCase();
const dash = (s) => s.replace(/\s+/g, '-');
console.log(pipe(trim, lower, dash)('  Hello Big World '));  // -> hello-big-world
console.log(['1', '2', '3'].map(parseInt).join());           // -> 1,NaN,NaN
console.log(['1', '2', '3'].map(Number).join());             // -> 1,2,3
```

## Immutable updates

```js
const state = { user: { name: 'A' }, tags: ['x'] };
const next = { ...state, user: { ...state.user, name: 'B' } };
console.log(state.user.name, next.user.name);   // -> A B
console.log(next.tags === state.tags);          // -> true
console.log([3, 1, 2].toSorted().join());       // -> 1,2,3
```

## Functional core, imperative shell

```text
read input (effect) -> pure decisions -> write output (effect)
```

The middle is where the bugs are, and it needs no mocks to test.

## Partial application

```js
const log = (level) => (message) => `[${level}] ${message}`;
const warn = log('warn');
console.log(warn('disk'));   // -> [warn] disk
```

## Common mistakes

- - Mutating arguments.
- - Point-free chains nobody can read.
- - Deep cloning everything instead of sharing structure.
- - Hidden effects such as time or randomness inside "pure" logic.
- - Recursion on very deep data without considering the stack.

## Interview questions

**1. Why do pure functions matter?**
They are predictable, trivially testable, safe to memoise and reorder, and they make change detection cheap.

**2. What is referential transparency?**
An expression can be replaced with its value without changing behaviour.

**3. How do immutable updates stay efficient?**
Only objects on the path to the change are copied; the rest are shared by reference.

**4. Implement pipe.**
Return a function that reduces the list of functions over the input, left to right.

**5. How do you test code that uses the current time?**
Pass the clock in as a dependency so the logic stays deterministic.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const add = (a) => (b) => a + b;
const inc = add(1);
console.log([1, 2].map(inc).join());
console.log([1, 2].reduce((acc, n) => [...acc, inc(n)], []).length);
console.log(typeof add(1));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2,3
2
function
```

`add(1)` is a function waiting for `b`. `map` passes extra arguments, but `inc` only uses the first.
