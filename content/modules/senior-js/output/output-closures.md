# Predict the output: closures

## 5-minute revision card

**Key rules**

- Closures capture variables, not values.
- Each function call creates new variables.
- `let` in a loop creates a binding per iteration; `var` does not.
- A value copied out earlier does not change.

**3 gotchas**

- `var` in loops shares one variable.
- Destructured values do not stay live.
- A closure made in an earlier render or call sees that call's variables.

**3 interview one-liners**

- *What is captured?* The binding itself.
- *How get a new binding per iteration?* Use let.
- *What is a stale closure?* A function still using variables from an older call.

---

**Track:** Senior · **Level:** CORE. Method: draw each scope as a box, and write the current value inside it.

## Mental model

Every call opens a **new box**. Functions created inside keep a string tied to that box. To predict output, follow the string and read what is in the box **now**.

## A method

1. Mark every function call that creates a scope.
2. For each inner function, note which box it is tied to.
3. Update boxes as code runs.
4. Read at the moment of the call, not of creation.

```js
function make() {
  let v = 'first';
  const read = () => v;
  v = 'second';
  return read;
}
console.log(make()());   // -> second
```

## Copy versus live

```js
function counter() {
  let n = 0;
  return { inc: () => ++n, snapshot: n, get live() { return n; } };
}
const c = counter();
c.inc();
console.log(c.snapshot, c.live);   // -> 0 1
```

## Common mistakes

- - Reading the value at creation time instead of call time.
- - Assuming two factory calls share state.
- - Forgetting that `var` ignores blocks.
- - Missing shadowing parameters.
- - Overlooking that getters are evaluated on access.

## Interview questions

**1. Why does a var loop with timeouts print the final value?**
All callbacks share one function-scoped variable, read after the loop has ended.

**2. Do two calls to a factory share variables?**
No, each call creates its own scope.

**3. How can a closure see an outdated value in React?**
It was created during an earlier render and refers to that render's variables.

**4. How would you fix a var loop without let?**
Wrap the body in a function that receives the value as a parameter.

**5. Are closures expensive?**
Rarely; but they keep referenced variables alive, which matters for large data and long-lived callbacks.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
var fns = [];
for (var i = 0; i < 2; i++) {
  const j = i;
  fns.push(() => console.log(i, j));
}
fns.forEach((f) => f());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 0
2 1
```

`i` is one shared `var`, now 2. `j` is a fresh `const` in each iteration.
