# Predict the output: hoisting and scope

## 5-minute revision card

**Key rules**

- Declarations are processed before execution.
- Functions hoist whole; `var` as undefined; `let`, `const`, `class` stay uninitialised.
- Inner declarations shadow outer names for the entire scope.
- `typeof` of an undeclared name is "undefined", but TDZ names throw.

**3 gotchas**

- A later `var` inside a function hides the outer name from the first line.
- Function expressions are not callable early.
- `class` is not usable before its line.

**3 interview one-liners**

- *Why undefined, not an error, with var?* It is initialised to undefined during the memory phase.
- *What is the TDZ?* The time before a lexical declaration is evaluated.
- *Does a block limit var?* No.

---

**Track:** Senior · **Level:** CORE. Read each scope twice: first collect declarations, then execute.

## Mental model

Before the show starts, the stage crew **puts a name tag on every chair** in the room. Some chairs have a performer already (functions), some an empty note (var), some are roped off (let, const).

## Shadowing from the first line

```js
var x = 'outer';
function f() {
  console.log(x);
  var x = 'inner';
}
f();   // -> undefined
```

## Functions and variables with one name

```js
console.log(typeof item);   // -> function
var item = 3;
function item() {}
console.log(typeof item);   // -> number
```

## TDZ and typeof

```js
console.log(typeof neverDeclared);   // -> undefined
try { console.log(typeof later); let later = 1; } catch (e) { console.log(e.name); }
// -> ReferenceError
```

## Common mistakes

- - Treating `let` like `var`.
- - Ignoring that parameters are variables in the function scope.
- - Forgetting block scope for `const`.
- - Assuming order of source equals order of initialisation.
- - Calling arrow functions before assignment.

## Interview questions

**1. What is hoisted?**
All declarations are registered before execution, but only functions and var get usable values then.

**2. Why does the inner var hide the outer one early?**
The function scope already contains the name when execution begins.

**3. typeof on a TDZ variable?**
Throws a ReferenceError, unlike an undeclared name.

**4. Are classes hoisted?**
Their bindings are, but uninitialised until the declaration runs.

**5. How avoid hoisting surprises?**
Use const and let, declare before use, and lint.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
function test() {
  console.log(typeof inner, typeof value);
  var value = 1;
  function inner() {}
  {
    const value = 'block';
    console.log(value);
  }
  console.log(value);
}
test();
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
function undefined
block
1
```

`inner` is ready, `value` is an undefined `var`; the block has its own `const`.
