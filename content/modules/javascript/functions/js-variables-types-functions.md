# Variables, types and functions

This lesson is the vocabulary of JavaScript: how to store values, what kinds of values exist,
how to compare them, and how to package code into functions.

## Mental model

A variable is a **labelled box**. `const` boxes are taped shut (you can't put a different value in them),
`let` boxes can be refilled. Values come in two families: **primitives** (small, simple values like `5` or `"hi"`,
copied when you assign them) and **objects** (bigger things like arrays and functions, where the box holds a *reference*
pointing to the thing). A **function** is a recipe you write once and run many times; in JavaScript a recipe is itself a value
you can put in a box or hand to someone else.

## Variables

```js
const name = 'Asha';  // can't be reassigned: use by default
let score = 0;        // can be reassigned: use when the value changes
score = score + 10;

var old = 'avoid';    // the old way: function-scoped, hoisted strangely. Don't use it.
```

Rule of thumb: **`const` by default, `let` when you must reassign, never `var`.**
`const` does not make objects frozen: `const user = {}; user.age = 20;` is allowed (the box still points to the same object).

## Types

| Primitive type | Examples |
|---|---|
| `string` | `'hi'`, `"hi"`, `` `hi ${name}` `` (template literal) |
| `number` | `42`, `3.14`, `NaN`, `Infinity` (one number type for all) |
| `boolean` | `true`, `false` |
| `undefined` | a variable declared but not given a value |
| `null` | "intentionally empty" |
| `bigint`, `symbol` | rare in everyday code |

Everything else is an **object**: `{}`, `[]`, functions, dates.

`typeof` tells you the type: `typeof 'a'` is `"string"`. Two famous oddities: `typeof null` is `"object"` (a historical bug),
and `typeof []` is `"object"` (use `Array.isArray`).

## Equality: always `===`

```js
0 == '0'        // true  (== converts types first: "loose" equality)
0 === '0'       // false (=== compares type and value: "strict" equality)
null == undefined   // true
null === undefined  // false
```

Use `===` and `!==`. Loose equality's conversion rules are a classic source of bugs.

## Truthy and falsy

In an `if`, every value becomes `true` or `false`. The **falsy** values are:
`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Everything else is truthy, including `'0'`, `[]` and `{}`.

```js
const input = '';
if (!input) console.log('Please type something');
const display = input || 'Anonymous';   // || falls back on any falsy value
const count = 0 ?? 10;                   // ?? falls back only on null/undefined -> 0
```

## Functions: three ways to write them

```js
// 1. Function declaration (hoisted: can be called before this line)
function add(a, b) {
  return a + b;
}

// 2. Function expression (stored in a variable)
const subtract = function (a, b) {
  return a - b;
};

// 3. Arrow function (short; no own `this`, see the `this` lesson)
const multiply = (a, b) => a * b;          // one expression: returned automatically
const square = (n) => { return n * n; };   // with braces you need `return`
```

- **Parameters** are the names in the definition (`a`, `b`); **arguments** are the values you pass (`add(2, 3)`).
- A function without `return` returns `undefined`.
- **Default parameters:** `function greet(name = 'friend') { ... }`.

## Functions are first-class values

In JavaScript, a function is a value like any other. You can store it, pass it to another function, and return it:

```js
const sayHi = () => 'hi';
const run = (fn) => fn();       // takes a function as an argument
run(sayHi);                      // 'hi'

const makeAdder = (x) => (y) => x + y;  // returns a function
makeAdder(5)(2);                 // 7
```

A function passed to another function is called a **callback**. This idea powers `map`, event listeners, promises and React.
A function with no name (`() => 'hi'`) is an **anonymous function**.

## Common mistakes

- **Using `var`.** It leaks out of blocks and hoists as `undefined`. Use `let`/`const`.
- **`==` instead of `===`.** `'' == 0` is `true`. Use strict equality.
- **Forgetting `return` in a function with braces:** `const sq = (n) => { n * n }` returns `undefined`.
- **Thinking `const` freezes objects.** It only stops reassignment of the variable.
- **Using `||` for defaults when 0 or '' are valid values.** Use `??`.
- **Adding strings and numbers:** `'5' + 1` is `'51'`. Convert with `Number('5')`.

## Interview questions

**1. What is the difference between `var`, `let` and `const`?**
`var` is function-scoped and hoisted with `undefined`. `let` and `const` are block-scoped and in the temporal dead zone until declared; `const` can't be reassigned.

**2. What is the difference between `==` and `===`?**
`===` compares type and value. `==` converts the types first, which leads to surprises like `0 == ''` being true.

**3. What are the falsy values in JavaScript?**
`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined` and `NaN`.

**4. What is the difference between `null` and `undefined`?**
`undefined` means a value was never assigned; `null` is an empty value you assign on purpose.

**5. What does "functions are first-class citizens" mean?**
Functions are values: they can be stored in variables, passed as arguments and returned from other functions.

## Key points

- `const` by default, `let` when reassigning, never `var`.
- 7 primitive types plus objects; `typeof` checks them.
- Always use `===`. Know the 8 falsy values.
- Three ways to write functions; arrow functions are short and have no own `this`.
- Functions are values: pass them around (callbacks) and return them.
