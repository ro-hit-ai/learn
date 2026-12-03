# Property descriptors, Proxy and Reflect

## 5-minute revision card

**Key rules**

- Every property has a descriptor: value or get/set, plus writable, enumerable, configurable.
- `defineProperty` defaults all flags to false.
- `Object.freeze` is shallow.
- A Proxy trap intercepts an operation; `Reflect` performs the default one.
- `set` traps must return true to signal success.

**3 gotchas**

- Properties made with `defineProperty` are read-only and hidden unless you say otherwise.
- Proxies do not equal their targets, and private fields do not work through them.
- Forgetting to pass `receiver` to `Reflect.get` breaks inherited getters.

**3 interview one-liners**

- *freeze vs seal?* Freeze blocks adding, removing and changing; seal still allows changing values.
- *Why use Reflect inside traps?* It performs the standard behaviour correctly and returns success booleans.
- *What is a Proxy used for?* Validation, logging, reactivity, lazy loading and access control.

---

**Track:** Senior · **Level:** CORE. These tools power reactivity systems, ORMs, mocks and validators.

## Mental model

A descriptor is the **label on a property** saying what may be done to it. A Proxy is a **receptionist** in front of an object: every request passes the desk, where it can be logged, changed or refused. Reflect is the receptionist saying "do what you would normally do".

## Descriptors

```js
const user = {};
Object.defineProperty(user, 'id', { value: 7 });
console.log(Object.keys(user));                              // -> []
console.log(Object.getOwnPropertyDescriptor(user, 'id').writable); // -> false

const obj = { a: 1 };
console.log(Object.getOwnPropertyDescriptor(obj, 'a').enumerable); // -> true
```

## Locking objects

| | add | delete | change value |
|---|---|---|---|
| `preventExtensions` | no | yes | yes |
| `seal` | no | no | yes |
| `freeze` | no | no | no |

```js
const config = Object.freeze({ db: { port: 1 } });
config.db.port = 2;
console.log(config.db.port);          // -> 2
console.log(Object.isFrozen(config.db)); // -> false
```

## Proxy and Reflect

```js
const target = { age: 30 };
const guarded = new Proxy(target, {
  set(obj, key, value, receiver) {
    if (key === 'age' && !(value >= 0)) throw new RangeError('bad age');
    return Reflect.set(obj, key, value, receiver);
  },
  get(obj, key, receiver) {
    if (!(key in obj)) return 'missing';
    return Reflect.get(obj, key, receiver);
  },
});

guarded.age = 31;
console.log(target.age);       // -> 31
console.log(guarded.nope);     // -> missing
console.log(guarded === target); // -> false
try { guarded.age = -1; } catch (e) { console.log(e.message); } // -> bad age
```

Other traps: `has`, `deleteProperty`, `ownKeys`, `apply`, `construct`.

## Why receiver matters

```js
const base = { get who() { return this.name; } };
const proxy = new Proxy(base, { get: (t, k, r) => Reflect.get(t, k, r) });
const child = Object.create(proxy);
child.name = 'child';
console.log(child.who);   // -> child
```

## Costs and limits

Proxies add overhead on every access. Objects with internal slots (`Map`, `Date`) and private fields fail when accessed through a naive proxy.

## Common mistakes

- - Assuming `freeze` is deep.
- - Returning nothing from a `set` trap, which throws in strict mode.
- - Wrapping a `Map` in a proxy and calling its methods.
- - Using proxies in hot loops.
- - Hiding surprising behaviour behind a proxy with no documentation.

## Interview questions

**1. What is a property descriptor?**
Metadata for a property: either a value with writable, or get and set functions, plus enumerable and configurable flags.

**2. How would you deep freeze an object?**
Recursively freeze every object or function value, using a visited set to handle cycles.

**3. How do reactivity systems use Proxy?**
The get trap records which effect read which key; the set trap re-runs those effects when the key changes.

**4. Why pass receiver to Reflect.get?**
So that getters run with this set to the original object of the access, which matters with inheritance through a proxy.

**5. What cannot a proxy intercept?**
Strict equality, and direct access to internal slots or private fields of the target.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const o = {};
Object.defineProperty(o, 'x', { value: 1, enumerable: true });
o.x = 2;
console.log(o.x);
console.log(JSON.stringify(o));
console.log(delete o.x);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
{"x":1}
false
```

Defaults are `writable: false` and `configurable: false`, so the write is ignored in sloppy mode and `delete` returns false. It is enumerable, so JSON includes it.
