# The `this` keyword

`this` is the most misunderstood word in JavaScript, because unlike other variables its value is **not** decided by
where you write it. For normal functions it's decided by **how the function is called**.

## Mental model

`this` is the **"who's asking?"** of a function call. Look at the call site: what's to the **left of the dot** when the
function is called? That object is `this`. No dot, no owner: `this` is `undefined` (in strict mode).
Arrow functions are the exception: they don't have their own "who's asking". They borrow `this` from the place they were
**written**, like any other outer variable.

## The rules, in order

### 1. Method call: the object before the dot

```js
const user = {
  name: 'Asha',
  greet() { return `Hi, I'm ${this.name}`; },
};
user.greet();   // "Hi, I'm Asha"  (this = user)
```

### 2. Plain function call: `undefined` (strict mode) or the global object

```js
const greet = user.greet;  // copy the function out
greet();                   // no dot: this is undefined in strict mode
                           // -> TypeError: Cannot read properties of undefined
```

In strict mode (ES modules, classes, and React projects) `this` is `undefined`. In old non-strict scripts it falls back to the
global object (`window` in browsers). This is called **losing `this`**, and it happens whenever you pass a method as a callback.

### 3. Explicit binding: `call`, `apply`, `bind`

```js
function intro(city, country) { return `${this.name} from ${city}, ${country}`; }
const asha = { name: 'Asha' };

intro.call(asha, 'Pune', 'India');      // call: args one by one
intro.apply(asha, ['Pune', 'India']);   // apply: args as an array
const bound = intro.bind(asha, 'Pune'); // bind: returns a NEW function with this fixed
bound('India');
```

### 4. `new`: a brand-new object

```js
function User(name) { this.name = name; }
const u = new User('Asha');   // this = the new object, which is returned
```

Classes work the same way (`class User { constructor(name) { this.name = name; } }`).

### 5. Arrow functions: no own `this`

```js
const timer = {
  seconds: 0,
  start() {
    setInterval(() => {
      this.seconds++;   // arrow: uses start()'s this, which is timer
    }, 1000);
  },
};
```

With a normal `function` callback inside `setInterval`, `this` would *not* be `timer`. Arrow functions fix that,
which is why they're used for callbacks. But **don't** use an arrow as an object method:

```js
const bad = { name: 'Asha', greet: () => this.name };  // this comes from outside the object: not bad
```

## In the browser: event listeners

```js
button.addEventListener('click', function () {
  console.log(this);   // the button (a normal function gets the element)
});
button.addEventListener('click', () => {
  console.log(this);   // NOT the button (arrow takes the outer this); use event.currentTarget instead
});
```

## Quick decision table

| How it's called | `this` is |
|---|---|
| `obj.method()` | `obj` |
| `fn()` | `undefined` (strict) / global object (sloppy) |
| `fn.call(x)` / `fn.apply(x)` / `fn.bind(x)()` | `x` |
| `new Fn()` | the new object |
| arrow function | `this` of the surrounding code |

## Common mistakes

- **Passing a method as a callback** (`setTimeout(user.greet, 100)`) and losing `this`. Use an arrow wrapper or `bind`.
- **Arrow functions as object methods**, which can't see the object.
- **Expecting `this` to be the function itself.** It never is.
- **Using `this` in an event listener arrow function** to get the element. Use `event.currentTarget`.
- **Mixing up `call`/`apply`/`bind`.** `bind` doesn't call anything; it returns a new function.

## Interview questions

**1. How is the value of `this` determined?**
For normal functions, by how they are called: the object before the dot, `new`, or explicit `call`/`apply`/`bind`; otherwise `undefined` in strict mode. Arrow functions take `this` from their surrounding scope.

**2. What is the difference between `call`, `apply` and `bind`?**
`call` and `apply` invoke the function immediately with a given `this` (arguments listed vs. in an array). `bind` returns a new function with `this` (and optionally arguments) fixed.

**3. How do arrow functions handle `this`?**
They don't have their own; they use the `this` of the scope where they are defined, and `call`/`bind` can't change it.

**4. Why does `setTimeout(obj.method, 0)` lose `this`?**
The function is passed without its object and later called as a plain function, so `this` is `undefined` (or the global object).

**5. What is `this` inside a function called with `new`?**
A newly created object, which the constructor returns automatically.

## Key points

- Normal functions: `this` = what's left of the dot at call time.
- No dot: `undefined` in strict mode.
- `call`/`apply` call now with a chosen `this`; `bind` makes a new bound function.
- `new` creates a fresh object as `this`.
- Arrow functions borrow `this` from where they're written: perfect for callbacks, wrong for object methods.
