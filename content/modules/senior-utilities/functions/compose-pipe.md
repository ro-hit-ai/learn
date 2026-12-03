# Compose and pipe

## 5-minute revision card

**Key rules**

- `pipe` applies left to right, `compose` right to left.
- The first function may take many arguments; the rest take one.
- No functions means identity.
- Async pipes await each step.

**3 gotchas**

- `reduce` without an initial value throws on an empty list.
- A step that forgets to return passes undefined on.
- Middleware calling `next` twice runs the rest twice.

**3 interview one-liners**

- *Difference?* Only the order of application.
- *How compose async functions?* Reduce over a promise.
- *What is middleware composition?* Each layer decides when to call the next one.

---

**Track:** Senior · **Level:** CORE.

## Mental model

An **assembly line**: pipe lists the stations in the order the part travels; compose writes them like nested function calls, inside out.

## Both directions

```js
const pipe = (...fns) => (x) => fns.reduce((v, f) => f(v), x);
const compose = (...fns) => (x) => fns.reduceRight((v, f) => f(v), x);
const double = (n) => n * 2;
const inc = (n) => n + 1;
console.log(pipe(double, inc)(5));      // -> 11
console.log(compose(double, inc)(5));   // -> 12
console.log(pipe()(9));                 // -> 9
```

## Async

```js
const pipeAsync = (...fns) => (x) => fns.reduce((p, f) => p.then(f), Promise.resolve(x));
pipeAsync(async (n) => n + 1, (n) => n * 3)(1).then((v) => console.log(v));
// output:
//   6
```

## Middleware (the onion)

```text
A before -> B before -> handler -> B after -> A after
```

Each middleware receives `next`; code after `await next()` runs on the way out. Express and Koa-style servers and Redux use variations of this.

## Common mistakes

- - Reversing the order by accident.
- - Passing multiple arguments only to some steps without saying so.
- - Mixing sync and async without awaiting.
- - Not guarding against double `next`.
- - Deep pipelines that hide errors.

## Interview questions

**1. Implement pipe.**
Return a function that reduces the functions over the initial value from left to right; allow the first to receive all arguments if needed.

**2. Compose vs pipe?**
Same idea; compose applies right to left to mirror mathematical notation.

**3. How do errors behave in an async pipe?**
A rejection skips the remaining steps and rejects the returned promise.

**4. How does middleware differ from a pipe?**
Middleware controls whether and when the next layer runs and can act after it.

**5. Why detect double next calls?**
It would run downstream logic twice and send duplicate responses.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const run = (mws) => (i) => mws[i]?.(() => run(mws)(i + 1));
run([
  (next) => { console.log('A in'); next(); console.log('A out'); },
  (next) => { console.log('B in'); next(); console.log('B out'); },
])(0);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
A in
B in
B out
A out
```

Each layer's second half runs after everything inside it has returned.
