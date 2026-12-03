# Closures

A **closure** is a function together with the variables it could see when it was created.
Functions in JavaScript remember where they were born.

## Mental model

When a function is created, it packs a **backpack** containing a reference to the scope it was written in.
Wherever the function goes (returned from another function, passed as a callback, run a minute later by `setTimeout`),
it carries that backpack and can still read and change the variables inside it, even after the outer function has finished.
The backpack holds **live variables, not copies of their values**.

## Scope first

JavaScript uses **lexical scope**: where you *write* a variable decides who can see it.

```js
const greeting = 'Hi';

function outer() {
  const name = 'Asha';
  function inner() {
    console.log(greeting, name); // inner can see both
  }
  inner();
}
```

`inner` can read `name` because it is written inside `outer`. Code outside `outer` cannot read `name`.

## The surprising part

The inner function keeps access to those variables **even after the outer function has returned**.

```js
function makeGreeter(name) {
  return function () {
    return `Hello, ${name}!`;
  };
}

const greetAsha = makeGreeter('Asha');
greetAsha(); // "Hello, Asha!"  <- makeGreeter finished long ago, but `name` is still alive
```

Each call to `makeGreeter` creates a **new** scope, so every returned function has its own `name`.

## Why it matters: private state

Closures let you hide data. Nobody outside can change `balance` except through the functions you return.

```js
function makeWallet() {
  let balance = 0; // private
  return {
    deposit(amount) { balance += amount; },
    getBalance() { return balance; },
  };
}
```

You will use this idea all the time in React: every event handler inside a component is a closure
over that render's props and state.

## Where else closures show up

- **Callbacks and timers:** `setTimeout(() => console.log(user), 1000)` remembers `user`.
- **Function factories:** `makeAdder(5)` returns a function that adds 5.
- **Once / memoize helpers:** remembering whether something ran, or cached results.
- **Module pattern:** private variables with a public API (before ES modules existed).

## Classic interview puzzle: `var` in loops

```js
for (var i = 1; i <= 3; i++) {
  setTimeout(() => console.log(i), i * 1000); // 4, 4, 4
}
for (let j = 1; j <= 3; j++) {
  setTimeout(() => console.log(j), j * 1000); // 1, 2, 3
}
```

`var` creates **one** `i` shared by every callback; by the time they run, the loop has finished and `i` is 4.
`let` creates a fresh `j` for each loop pass, so each callback closes over its own.
(Without `let`, the old fix was to wrap the body in a function that takes `i` as a parameter, creating a new scope per iteration.)

## Memory

Variables in a closure stay alive as long as the function does. That's usually what you want,
but a closure kept forever (for example, an event listener never removed) also keeps everything it references in memory.

## Common mistakes

- **Expecting a closure to capture a value snapshot.** It captures the *variable*; if the variable changes later, the closure sees the new value.
- **`var` in loops with async callbacks.** Use `let`.
- **Accidentally sharing state:** creating the "private" variable outside the factory function makes every instance share it.
- **Stale values in React:** a callback created in an old render still sees that render's state. (You'll meet this in Week 2.)
- **Never removing listeners or intervals**, so their closures keep data in memory.

## Interview questions

**1. What is a closure?**
A function bundled with references to the variables of the scope where it was defined, which it keeps access to even after that scope has finished.

**2. Give practical uses of closures.**
Private state (counters, wallets), function factories, `once`/memoize helpers, callbacks and timers, the module pattern.

**3. Why does a `for` loop with `var` and `setTimeout` print the same number each time? How do you fix it?**
All callbacks share one `var` variable and read its final value. Use `let` (a new binding per iteration) or wrap the body in a function that receives the value.

**4. Does a closure copy variables or reference them?**
It references them; changes to the variable are visible inside the closure.

**5. Can closures cause memory leaks?**
Yes: anything referenced by a long-lived closure (a listener or interval never removed) can't be garbage-collected.

## Key points

- A closure = function + the variables in scope where it was created.
- Variables in a closure stay alive as long as the function does.
- Each call of the outer function creates a separate set of variables.
- Use closures for private state, factories and callbacks.
- Prefer `let`/`const`; `var` leaks out of blocks.
