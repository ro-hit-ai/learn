# Modules in depth

## 5-minute revision card

**Key rules**

- ESM imports are static, hoisted and read-only live bindings.
- A module is evaluated once, after its dependencies.
- CommonJS `require` is synchronous and returns the current `module.exports`.
- Cycles can expose uninitialised bindings.
- `import()` returns a promise and enables code splitting.

**3 gotchas**

- Destructuring from `require` copies the value at that moment.
- Reading a cyclic `const` import too early throws in ESM.
- Node ESM needs file extensions.

**3 interview one-liners**

- *What is a live binding?* The importer sees the exporter's current value.
- *ESM vs CJS loading?* ESM is parsed and linked before evaluation; CJS runs as it is required.
- *What is tree shaking?* Removing exports that static analysis shows are unused.

---

**Track:** Senior · **Level:** CORE. Module behaviour explains "undefined import" bugs, circular dependencies and bundle size.

## Mental model

ESM builds the **whole wiring diagram first**, then switches the modules on one by one, deepest first. Imports are **windows** into the other module, not photocopies. CommonJS instead opens boxes as it meets them and hands you whatever is inside right then.

## Live bindings

```javascript
// file: counter.mjs
export let count = 0;
export function increment() { count += 1; }
```

```javascript
// file: main.mjs
import { count, increment } from './counter.mjs';
console.log(count);        // -> 0
increment();
console.log(count);        // -> 1
```

Assigning to `count` in `main.mjs` would throw: importers may only read.

## CommonJS copies

```js
const exportsObject = { count: 0, increment() { exportsObject.count += 1; } };
const { count, increment } = exportsObject;   // like destructuring require()
increment();
console.log(count);                 // -> 0
console.log(exportsObject.count);   // -> 1
```

## Evaluation order

```text
main -> a -> c
     -> b -> c
evaluated: c, a, b, main     (each once, dependencies first, in import order)
```

## Cycles

If `a` imports `b` and `b` imports `a`, one of them runs while the other is only partly initialised. Function declarations are usable; `let`, `const` and `class` bindings throw until evaluated. Fix by moving shared code to a third module or reading the import later, inside a function.

## Interop

ESM can `import` CommonJS (the `module.exports` object becomes the default export). Recent Node versions can also `require` many ES modules, provided they have no top-level await. Use `createRequire` when you need `require` inside ESM.

## Dynamic import

```js
const loadPath = async () => {
  const path = await import('node:path');
  console.log(path.posix.join('a', 'b'));
};
loadPath();
// output:
//   a/b
```

## Common mistakes

- - Treating imports as copies.
- - Barrel files that create cycles and defeat tree shaking.
- - Side effects at import time that depend on order.
- - Mixing styles without understanding interop.
- - Dynamic import of a fully computed path that bundlers cannot analyse.

## Interview questions

**1. How do ES modules differ from CommonJS?**
ESM syntax is static, so dependencies are known before running; bindings are live and read-only; loading can be asynchronous. CommonJS resolves at runtime with require and returns an object value.

**2. What happens with circular imports?**
The graph is still linked; one module evaluates first and may see another's bindings uninitialised, giving errors for const and class, or an incomplete object in CommonJS.

**3. What enables tree shaking?**
Static import and export, plus modules marked free of side effects.

**4. When do you use dynamic import?**
Route or feature splitting, optional dependencies, and loading based on runtime conditions.

**5. Why avoid top-level side effects?**
They make behaviour depend on import order, hinder testing and stop unused code being removed.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const registry = {};
function load(name, factory) {
  if (!registry[name]) {
    console.log('evaluating ' + name);
    registry[name] = factory();
  }
  return registry[name];
}
const c = () => load('c', () => ({}));
const a = () => load('a', () => { c(); return {}; });
const b = () => load('b', () => { c(); return {}; });
a();
b();
a();
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
evaluating a
evaluating c
evaluating b
```

`load` logs **before** running the factory, so `a` is announced, then its dependency `c`, then `b`, which finds `c` cached. Real ES modules differ: dependencies are **evaluated** first (`c`, `a`, `b`), because the graph is known before any module runs.
