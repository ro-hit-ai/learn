# Deep clone

## 5-minute revision card

**Key rules**

- Primitives are returned as they are.
- Keep a map from original to clone before recursing.
- Special types need special handling.
- `structuredClone` cannot copy functions.
- Class instances lose their prototype in many cloning methods.

**3 gotchas**

- JSON cloning drops undefined and functions, and turns dates into strings.
- Registering the clone after recursing breaks cycles.
- `typeof null` is "object".

**3 interview one-liners**

- *Fastest safe built-in?* structuredClone.
- *How handle cycles?* A WeakMap of already cloned objects.
- *Why not JSON?* It loses types and throws on cycles.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Photocopying a **web of linked folders**. Before copying a folder's pages, write down "folder X has copy Y", so a link back to X points at Y instead of starting again for ever.

## What JSON loses

```js
const src = { d: new Date(0), u: undefined, n: NaN };
const out = JSON.parse(JSON.stringify(src));
console.log(typeof out.d);            // -> string
console.log('u' in out, out.n);       // -> false null
```

## structuredClone

```js
const a = { when: new Date(0), tags: new Set([1]) };
a.self = a;
const b = structuredClone(a);
console.log(b.self === b, b.tags.has(1), b.when instanceof Date);  // -> true true true
try { structuredClone({ f() {} }); } catch (e) { console.log(e.name); }  // -> DataCloneError
```

## Your own version

1. Return non-objects.
2. If seen, return the stored clone.
3. Create an empty container of the right kind.
4. **Store it**, then fill it.

## Common mistakes

- - Shallow copying and calling it deep.
- - Forgetting symbol keys.
- - Treating dates as plain objects.
- - Cloning functions by pretending.
- - Stack overflow on very deep data with no plan.

## Interview questions

**1. Implement deepClone.**
Recurse over containers, special-casing dates, maps, sets and arrays, with a WeakMap from source to clone created before filling.

**2. Why a WeakMap?**
It maps objects without preventing garbage collection and handles shared and cyclic references.

**3. What can structuredClone not copy?**
Functions, DOM nodes and prototype chains of class instances.

**4. How preserve prototypes?**
Create the copy with Object.create(Object.getPrototypeOf(source)), accepting that private fields still cannot be copied.

**5. When should you avoid cloning?**
When structural sharing with immutable updates does the job at far lower cost.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
class P { hi() { return 1; } }
const c = structuredClone({ p: new P() });
console.log(typeof c.p.hi);
console.log(c.p instanceof P);
const shared = {};
const d = structuredClone([shared, shared]);
console.log(d[0] === d[1]);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
undefined
false
true
```

The prototype is not preserved, so methods vanish. Shared references stay shared inside the clone.
