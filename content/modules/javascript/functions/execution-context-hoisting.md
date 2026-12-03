# Execution context, the call stack and hoisting

Why can you call some functions before they're defined, but not others? Why does a `let` variable throw an error
while a `var` gives `undefined`? The answer is how JavaScript **prepares** code before running it.

## Mental model

Every time JavaScript runs code, it creates an **execution context**: a **workspace** with two areas.
A **memory area** (the variable environment) where names are stored, and a **code area** where lines run one by one.
Each workspace is built in **two phases**: first it *scans* the code and reserves memory for every declaration (that's **hoisting**),
then it *executes* line by line. Workspaces are stacked like plates on the **call stack**: the one on top is the one running.

## Phase 1: memory creation

Before running a single line, JavaScript scans the code and sets up memory:

| Declaration | What is stored in phase 1 |
|---|---|
| `function greet() {...}` | the **whole function** |
| `var x = 5` | `x` = `undefined` |
| `let y = 5` / `const z = 5` | `y`, `z` are reserved but **uninitialized** (in the "temporal dead zone") |
| `const f = () => {}` | `f` uninitialized, like any `const` |

## Phase 2: execution

Now the lines run top to bottom, assigning real values and calling functions.

```js
console.log(x);        // undefined   (var was hoisted with undefined)
console.log(greet());  // "hi"        (function declarations are hoisted whole)
console.log(y);        // ReferenceError: Cannot access 'y' before initialization

var x = 5;
let y = 10;
function greet() { return 'hi'; }
```

## The temporal dead zone (TDZ)

The time between the start of a scope and the line where a `let`/`const` is declared is its **temporal dead zone**.
Touching the variable there throws a `ReferenceError`. That's a feature: it turns "used before it was set" bugs into loud errors
instead of silent `undefined`s.

## undefined vs not defined

- **`undefined`**: the name exists in memory but has no value yet (`var x;` or a missing argument).
- **"x is not defined"** (`ReferenceError`): the name doesn't exist in any reachable scope at all.

## The global execution context

When a script starts, JavaScript creates the **global execution context**. In a browser, global `var` declarations and
function declarations become properties of `window` (in Node, the global object is `globalThis`); `let`/`const` at the
top level do not.

## The call stack

Each function call creates a **new execution context** and pushes it on the call stack. When the function returns,
its context is popped off.

```js
function a() { b(); console.log('a done'); }
function b() { console.log('in b'); }
a();
```

```
Stack over time:
[global]  ->  [global, a]  ->  [global, a, b]  ->  [global, a]  ->  [global]
```

Each context has its **own memory**, which is why a function's local variables don't clash with others.

Infinite recursion keeps pushing contexts until the stack is full: **"Maximum call stack size exceeded"** (a stack overflow).

You can see the stack live: in DevTools **Sources**, set a breakpoint and look at the **Call Stack** panel.

## Common mistakes

- **Calling a function expression or arrow function before its line.** Only function *declarations* are hoisted whole.
- **Believing `let` and `const` aren't hoisted.** They are hoisted, but stay uninitialized (TDZ) until their line runs.
- **Relying on `var` hoisting.** Code that reads a variable before setting it is a bug even when it doesn't crash.
- **Confusing "undefined" with "not defined".** The first is a value; the second is an error about a missing name.
- **Recursion without a base case**, ending in a stack overflow.

## Interview questions

**1. What is an execution context?**
The environment in which code runs: a memory component for variables and functions, a code component that runs line by line, and the value of `this`. It's created in a memory phase and an execution phase.

**2. What is hoisting?**
During the memory phase, declarations are registered before code runs: functions completely, `var` as `undefined`, and `let`/`const` uninitialized.

**3. What is the temporal dead zone?**
The period from the start of a scope until a `let`/`const` declaration runs. Accessing the variable then throws a `ReferenceError`.

**4. What is the call stack?**
A stack of execution contexts. Calling a function pushes one; returning pops it. JavaScript runs only the context on top.

**5. What is the difference between `undefined` and "not defined"?**
`undefined` is a value for a declared variable without a value; "not defined" is a `ReferenceError` because the name doesn't exist.

## Key points

- Every run of code gets an execution context: memory phase, then execution phase.
- Functions are hoisted whole; `var` as `undefined`; `let`/`const` stay in the TDZ.
- The call stack tracks which function is running.
- Prefer `let`/`const`, and declare things before using them.
