# Predict the output: this

## 5-minute revision card

**Key rules**

- `new` beats `bind`, which beats call-site rules.
- `bind` cannot be re-bound.
- Arrows use the surrounding `this`.
- Only the last object before the dot matters.

**3 gotchas**

- Extracting a method loses `this`.
- Arrow methods in object literals do not see the object.
- `call` on an arrow changes nothing.

**3 interview one-liners**

- *What does a.b.c() use as this?* a.b.
- *Can bind be overridden?* Not by call or another bind; only new ignores it.
- *Where do arrows get this?* From where they were written.

---

**Track:** Senior · **Level:** CORE. Always find the **call site** first.

## Mental model

Ask in order: was it `new`? bound? `call`/`apply`? a dot? Otherwise nothing. Arrows skip the whole questionnaire and look outward.

## Priority

```js
function who() { return this && this.name; }
const bound = who.bind({ name: 'first' });
console.log(bound.call({ name: 'second' }));          // -> first
console.log(bound.bind({ name: 'third' })());         // -> first
function Maker() { this.name = 'new'; }
const BoundMaker = Maker.bind({ name: 'ignored' });
console.log(new BoundMaker().name);                   // -> new
```

## The last dot

```js
const a = { name: 'a', b: { name: 'b', who() { return this.name; } } };
console.log(a.b.who());   // -> b
```

## Arrows

```js
const o = {
  name: 'o',
  regular() { return [1].map(() => this.name)[0]; },
};
console.log(o.regular());   // -> o
```

## Common mistakes

- - Judging by where a function is defined (for normal functions).
- - Expecting `call` to affect arrows.
- - Forgetting `new` creates a fresh object.
- - Missing that callbacks are plain calls.
- - Confusing class field arrows with prototype methods.

## Interview questions

**1. Order the this binding rules.**
new, then explicit bind, call and apply, then method call on an object, then default; arrows are lexical.

**2. Why does bind stick?**
It creates a bound function whose internal this is fixed; later call or bind cannot change it.

**3. What is this in an array callback?**
Undefined in strict mode unless a thisArg is passed; arrows use the outer this.

**4. How do class fields with arrows behave?**
Each instance gets its own arrow whose this is that instance.

**5. How do you keep this in a callback?**
Use an arrow wrapper or bind.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const obj = {
  name: 'obj',
  make() {
    return () => this.name;
  },
};
const f = obj.make();
console.log(f.call({ name: 'other' }));
const g = obj.make.call({ name: 'x' });
console.log(g());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
obj
x
```

The arrow takes `this` from the `make` call that created it; `call` on the arrow is ignored, `call` on `make` matters.
