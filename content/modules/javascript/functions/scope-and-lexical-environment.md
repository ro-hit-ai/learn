# Scope, the scope chain and the lexical environment

**Scope** answers one question: *from this line of code, which variables can I see?*
Getting it right explains closures, shadowing bugs, and why `let` in a loop behaves differently from `var`.

## Mental model

Scopes are **nested rooms with one-way windows**. From inside a room you can look *outward* through the windows
into every surrounding room, all the way to the global room. You can never look *into* a room nested inside yours.
When you use a variable, JavaScript searches your room first, then the next room out, and so on. That outward search path
is the **scope chain**. Which room a function sits in is decided by **where you wrote it**, not where you call it.

## Kinds of scope

```js
const appName = 'MERN Sprint';         // global scope: visible everywhere

function greet(user) {                 // function scope
  const greeting = 'Hello';
  if (user) {                          // block scope: { ... }
    const message = `${greeting}, ${user}!`;
    return message;
  }
  // message is not visible here
}
// greeting and user are not visible here
```

- **Global scope:** declared outside any function or block.
- **Function scope:** declared inside a function (parameters too).
- **Block scope:** `let` and `const` inside any `{ }` (if, for, while, or a bare block). `var` **ignores** blocks.

## The lexical environment

Each scope has a **lexical environment**: its own variables **plus a reference to the outer (parent) environment**.
"Lexical" means *based on where the code is written*.

```js
const x = 'global';
function outer() {
  const y = 'outer';
  function inner() {
    const z = 'inner';
    console.log(x, y, z);   // finds z here, y one level out, x at the global level
  }
  inner();
}
outer();
```

Scope chain for `inner`: `inner` -> `outer` -> global. If a name isn't found anywhere on the chain: `ReferenceError: ... is not defined`.

### Lexical, not dynamic

```js
const label = 'global';
function show() { console.log(label); }
function run() {
  const label = 'run';
  show();          // prints 'global': show was *written* in the global scope
}
run();
```

## Block scope and shadowing

**Shadowing** is declaring a variable with the same name in an inner scope. The inner one hides the outer one *inside that scope*:

```js
let count = 1;
{
  let count = 2;        // shadows the outer count inside this block
  console.log(count);   // 2
}
console.log(count);     // 1
```

**Illegal shadowing:** you can't shadow a `let` with a `var` in an inner block, because `var` tries to escape to the
function scope where the `let` already lives: `let a = 1; { var a = 2; }` is a `SyntaxError`.

## `var` vs `let` in loops

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));  // 3 3 3
for (let j = 0; j < 3; j++) setTimeout(() => console.log(j));  // 0 1 2
```

`var i` is one variable shared by all callbacks. `let j` creates a **new binding for each iteration**, so each callback sees its own `j`.

## Common mistakes

- **Expecting a variable declared in an `if` block to exist after it.** `let`/`const` stay inside the block.
- **Accidentally shadowing** a variable you meant to update: `let total = 0; items.forEach(i => { let total = total + i; })`.
- **Assuming scope depends on where a function is called.** It depends on where it's written.
- **Creating globals by accident:** assigning to an undeclared name (`count = 5`) creates a global in sloppy mode. Always declare with `let`/`const`.
- **Using `var` in loops with callbacks.** Use `let`.

## Interview questions

**1. What is scope?**
The region of code where a variable can be accessed: global, function or block.

**2. What is the scope chain?**
The chain of lexical environments JavaScript searches outward through to find a variable, ending at the global scope.

**3. What is a lexical environment?**
A scope's local variables plus a reference to its parent environment, determined by where the code is written.

**4. What is shadowing, and what is illegal shadowing?**
Shadowing is an inner variable with the same name hiding an outer one. Shadowing a `let` with a `var` in an inner block is illegal because `var` isn't block-scoped.

**5. Why does `var` in a `for` loop with `setTimeout` print the same number?**
`var` creates one variable for the whole function, so every callback reads its final value. `let` creates a new binding per iteration.

## Key points

- Global, function and block scope; `let`/`const` respect blocks, `var` doesn't.
- Lookups go outward along the scope chain, never inward.
- Scope is **lexical**: decided by where code is written.
- Inner variables can shadow outer ones with the same name.
- This chain of environments is exactly what makes closures (next lesson) work.
