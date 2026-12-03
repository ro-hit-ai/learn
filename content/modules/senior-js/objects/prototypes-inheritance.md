# Prototypes and inheritance

## 5-minute revision card

**Key rules**

- Property reads climb the `[[Prototype]]` chain until found or `null`.
- Writes normally create an own property that shadows the inherited one.
- `Fn.prototype` becomes the `[[Prototype]]` of objects made by `new Fn()`.
- `class` uses prototypes but adds real rules: strict mode, TDZ, `new` required, `super`, private fields.
- Never let user-controlled keys reach `__proto__`, `constructor` or `prototype`.

**3 gotchas**

- Mutating an inherited array or object changes it for everyone who shares it.
- Replacing `Fn.prototype` loses `constructor` and changes what `instanceof` says.
- Arrow functions have no `prototype` and cannot be used with `new`.

**3 interview one-liners**

- *What is prototypal inheritance?* Objects delegate property lookups to the object on their `[[Prototype]]` link.
- *Is `class` just sugar?* It uses prototypes but adds behaviour plain constructor functions do not have.
- *What is prototype pollution?* Untrusted keys adding properties to `Object.prototype`, which every object inherits.

---

JavaScript has no copying of methods into instances and no blueprint classes underneath. It has **objects that delegate to other objects**. Interviewers probe this because it separates people who use `class` from people who know what it does.

**Track:** Senior · **Level:** CORE

## Mental model

Think of **asking a question up a family line**. You ask an object for `greet`. If it doesn't know, it doesn't copy the answer from anyone: it **forwards the question** to its parent object, which may forward it again, until someone answers or the line ends at `null`. The answer may live far up the line, but it is always answered **on behalf of the object you originally asked** (that is what `this` is).

## The chain

Every object has an internal link, `[[Prototype]]`: another object or `null`. Read it with `Object.getPrototypeOf`.

```text
   asha                 User.prototype             Object.prototype
 +----------------+    +--------------------+     +------------------+
 | name: 'Asha'   |    | greet()            |     | toString()       |
 | [[Prototype]] -+--> | constructor: User  |     | hasOwnProperty() |
 +----------------+    | [[Prototype]] -----+---> | [[Prototype]] ---+--> null
                       +--------------------+     +------------------+
```

`Fn.prototype` is a different thing: an ordinary property on functions, used as the `[[Prototype]]` of objects made with `new Fn()`.

```js
function User(name) { this.name = name; }
User.prototype.greet = function () { return 'Hi ' + this.name; };

const asha = new User('Asha');
console.log(asha.greet());                                        // -> Hi Asha
console.log(Object.getPrototypeOf(asha) === User.prototype);      // -> true
console.log(Object.getPrototypeOf(User) === Function.prototype);  // -> true
console.log((() => {}).prototype);                                // -> undefined
```

## Reading climbs, writing does not

A read walks the chain. A write normally creates an **own** property that **shadows** the inherited one. (Exceptions: an inherited setter runs instead, and an inherited non-writable property blocks the write.)

```js
const defaults = { theme: 'light', tags: [] };
const prefs = Object.create(defaults);

prefs.theme = 'dark';
console.log(defaults.theme);                  // -> light
prefs.tags.push('js');                        // a READ of tags, then a mutation
console.log(defaults.tags);                   // -> [ 'js' ]
console.log(Object.hasOwn(prefs, 'tags'));    // -> false
```

## What new does

1. Creates an object whose `[[Prototype]]` is `Fn.prototype`.
2. Calls `Fn` with `this` set to it.
3. If `Fn` returns an object or function, that is the result; otherwise the new object is.

```js
function A() { this.x = 1; return 42; }
function B() { this.x = 1; return { y: 2 }; }
console.log(new A().x);   // -> 1
console.log(new B().x);   // -> undefined
```

## class is the same machinery, with rules

```js
class Animal {
  constructor(name) { this.name = name; }
  speak() { return this.name + ' makes a sound'; }
}
class Dog extends Animal {
  speak() { return super.speak() + ': woof'; }
}
console.log(new Dog('Rex').speak());                                     // -> Rex makes a sound: woof
console.log(Object.getPrototypeOf(Dog.prototype) === Animal.prototype);  // -> true
console.log(Object.getPrototypeOf(Dog) === Animal);                      // -> true
```

`extends` builds two chains: instance methods and static methods. Beyond hand-written constructors, `class` adds: strict mode, the temporal dead zone, an error when called without `new`, non-enumerable methods, `super`, and the rule that a subclass has no `this` until `super()` returns (the parent creates the object, which is why extending `Error` or `Array` works).

## Private fields (short)

`#field` exists only inside the class body. It is not a property, so it is not on the prototype chain, not in `Object.keys` and not reachable with brackets.

```js
class Counter {
  #count = 0;
  increment() { return ++this.#count; }
}
const c = new Counter();
console.log(c.increment());     // -> 1
console.log(Object.keys(c));    // -> []
console.log(c['#count']);       // -> undefined
```

## instanceof and own keys

`obj instanceof C` asks whether `C.prototype` is on `obj`'s chain **now**.

```js
function C() {}
const c = new C();
C.prototype = {};
console.log(c instanceof C);                         // -> false
console.log(Object.create(null) instanceof Object);  // -> false
```

`Object.keys` lists own enumerable string keys; `for...in` also lists inherited ones; `Reflect.ownKeys` includes non-enumerable keys and symbols; `in` searches the whole chain. Across iframes use `Array.isArray`, not `instanceof`.

## Prototype pollution

Writing attacker-controlled keys deep into an object can reach `Object.prototype` and change **every** object.

```js
function unsafeMerge(target, source) {
  for (const key in source) {
    if (typeof source[key] === 'object' && source[key] !== null) {
      target[key] = target[key] || {};
      unsafeMerge(target[key], source[key]);
    } else target[key] = source[key];
  }
  return target;
}
unsafeMerge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
console.log(({}).isAdmin);        // -> true
delete Object.prototype.isAdmin;  // clean up
```

Defences: reject `__proto__`, `constructor` and `prototype`; copy only own keys; validate with a strict schema; use `Map` or `Object.create(null)` for untrusted dictionaries.

## Mixins (short) and composition

A **mixin** copies behaviour onto a prototype or object. It shares abilities without a second parent class, but name clashes are silent.

```js
const Swims = { swim() { return this.name + ' swims'; } };
class Duck { constructor(name) { this.name = name; } }
Object.assign(Duck.prototype, Swims);
console.log(new Duck('Donna').swim());  // -> Donna swims
```

Use inheritance for a stable "is a" relationship (`NotFoundError extends Error`); prefer composition when abilities mix and match.

## Common mistakes

- - Confusing `Fn.prototype` with the function's own `[[Prototype]]`.
- - Putting mutable data (arrays, objects) on a prototype, so all instances share it.
- - Replacing `Fn.prototype` with an object literal and losing `constructor`.
- - Using an arrow function as a prototype method, so `this` is not the instance.
- - Linking `Child.prototype = Parent.prototype`, which makes changes to the child affect the parent.
- - Using `for...in` without realising it includes inherited enumerable keys.
- - Writing a deep merge or "set by path" helper that accepts `__proto__` from user input.

## Interview questions

**1. Explain prototypal inheritance.**
Each object has a [[Prototype]] link to another object or null. A property read checks the object itself, then follows the links until it finds the name or reaches null. Nothing is copied; behaviour is delegated, and methods run with this set to the object the lookup started on.

**2. What is the difference between __proto__ and prototype?**
prototype is a normal property on constructor functions and classes, used as the [[Prototype]] of objects created with new. __proto__ is a legacy accessor on Object.prototype that exposes an object's [[Prototype]]; prefer Object.getPrototypeOf and Object.setPrototypeOf.

**3. What exactly happens when you call new Fn(a)?**
An object is created with Fn.prototype as its prototype, Fn runs with that object as this, and if Fn returns an object or function that value is used, otherwise the new object. For derived classes, the base constructor creates the object, which is why super() must run before this.

**4. Are classes just syntactic sugar?**
Mostly the same prototype mechanism, but not only sugar. Classes are strict, cannot be called without new, are in the temporal dead zone, have non-enumerable methods, support super and true private fields, and allow subclassing built-ins correctly.

**5. How does instanceof work, and when does it mislead you?**
It checks whether the constructor's prototype object is on the value's chain, unless Symbol.hasInstance overrides it. It misleads if prototype was reassigned after construction, across realms such as iframes where there are different Array constructors, and for objects with a null prototype.

**6. What is prototype pollution and how do you prevent it?**
An attacker gets a key such as __proto__ or constructor.prototype written through a merge or path-setting function, adding properties to Object.prototype that every object then inherits. Prevent it by rejecting those keys, validating input against a strict schema, using Map or null-prototype objects for dictionaries, and keeping merge libraries updated.

**7. When would you choose composition over inheritance?**
When behaviours combine in many ways, when the hierarchy is likely to change, or when the child would depend on parent internals. Inheritance suits stable, genuine subtype relationships such as custom error classes.

**8. Follow-up: where should a method live, on the instance or the prototype?**
On the prototype by default, so all instances share one function. Per-instance functions (including class fields holding arrows) cost memory per object but give a bound this, which is a deliberate trade for event handlers.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
function Parent() {}
Parent.prototype.items = [];
Parent.prototype.count = 0;

const a = new Parent();
const b = new Parent();
a.items.push('x');
a.count++;

console.log(b.items.length);
console.log(b.count);
console.log(Object.keys(a));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
0
[ 'count' ]
```

`a.items.push` reads the **shared** array and mutates it, so `b` sees it. `a.count++` reads the inherited 0 and then **writes** an own property on `a`, leaving the prototype and `b` unchanged. `items` never became an own key.
