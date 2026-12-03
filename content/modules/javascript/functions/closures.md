# Closures

A **closure** is a function together with the variables it could see when it was created.
Functions in JavaScript remember where they were born.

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

Closures let you hide data. Nobody outside can change `count` except through the functions you return.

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

## Classic pitfall: `var` in loops

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0); // 3, 3, 3
}
for (let j = 0; j < 3; j++) {
  setTimeout(() => console.log(j), 0); // 0, 1, 2
}
```

`var` creates **one** `i` shared by every callback. `let` creates a fresh `j` for each loop pass.

## Key points

- A closure = function + the variables in scope where it was created.
- Variables in a closure stay alive as long as the function does.
- Each call of the outer function creates a separate set of variables.
- Use closures for private state, factories and callbacks.
- Prefer `let`/`const`; `var` leaks out of blocks.
