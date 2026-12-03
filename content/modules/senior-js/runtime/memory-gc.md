# Memory and garbage collection

## 5-minute revision card

**Key rules**

- An object lives while it is reachable from the roots.
- Most objects die young; collectors are generational.
- Leaks in JavaScript are unwanted references, not forgotten frees.
- Weak collections do not keep their keys alive.
- Every cache needs a limit or weak keys.

**3 gotchas**

- Listeners and intervals keep their closures alive until removed.
- A `Map` used as a cache grows for ever.
- You cannot observe collection reliably: never build logic on it.

**3 interview one-liners**

- *How does GC decide what to free?* Whatever is no longer reachable from roots such as globals and the stack.
- *WeakMap vs Map?* WeakMap keys are objects held weakly, and it cannot be listed.
- *How do you find a leak?* Compare heap snapshots and follow the retaining path.

---

**Track:** Senior · **Level:** CORE. Servers that grow until they are killed and tabs that slow down are memory stories.

## Mental model

Imagine a **city of rooms connected by corridors**. The cleaners start at the entrances (roots) and mark every room they can walk to. Anything unmarked is demolished. A "leak" is a forgotten corridor that still reaches a room you no longer care about.

## Reachability

Roots include globals, the current call stack and active closures. Cycles are not a problem: two objects pointing at each other are freed if nothing reaches them.

```text
roots --> app --> cache --> entry 1 --> big buffer   (alive: reachable)
          A <--> B                                    (garbage: no path from roots)
```

## Generations

V8 allocates in a small young generation collected often and cheaply; survivors move to the old generation, collected less often with mark-sweep and compaction. Creating many long-lived objects costs more than creating short-lived ones.

## Common leaks

| Leak | Fix |
|---|---|
| Unbounded cache | LRU limit, TTL, or `WeakMap` |
| Listener or interval never removed | remove in cleanup; use `AbortController` |
| Detached DOM nodes held in a variable | drop the reference |
| Accidental global | strict mode, lint |
| Closure keeping a large object | extract only what is needed |

## Weak references

```js
const meta = new WeakMap();
let user = { id: 1 };
meta.set(user, { visits: 1 });
console.log(meta.get(user).visits);   // -> 1
console.log(meta.size);               // -> undefined
user = null;                          // the entry can now be collected
```

`WeakRef` and `FinalizationRegistry` exist, but collection timing is unspecified: use them only for optional caches.

## Listeners with one switch

```js
const target = new EventTarget();
const controller = new AbortController();
let hits = 0;
target.addEventListener('ping', () => hits++, { signal: controller.signal });
target.dispatchEvent(new Event('ping'));
controller.abort();
target.dispatchEvent(new Event('ping'));
console.log(hits);   // -> 1
```

## Investigating

In Chrome DevTools or `node --inspect`: take a snapshot, repeat the suspicious action, take another, compare, and read the **retainers** of the growing objects. `process.memoryUsage()` shows trends.

## Common mistakes

- - Setting variables to null everywhere instead of fixing the real owner.
- - Caching by string key with no eviction.
- - Adding listeners in a loop or on every render.
- - Blaming the collector before measuring.
- - Keeping whole request objects in long-lived structures.

## Interview questions

**1. How does garbage collection work in V8?**
Reachability from roots, with a generational design: frequent cheap collection of new objects, and mark, sweep and compact for the old generation, much of it incremental or concurrent.

**2. What causes memory leaks in JavaScript?**
References that outlive their usefulness: unbounded caches, forgotten timers and listeners, globals, detached DOM nodes and closures capturing large data.

**3. When is WeakMap the right tool?**
For data attached to objects whose lifetime you do not control, so the data disappears with the object.

**4. How would you debug a Node service whose memory only rises?**
Confirm with metrics, reproduce under load, compare heap snapshots, inspect retaining paths, fix the owner, and verify the graph flattens.

**5. Can circular references leak?**
Not with a tracing collector; they are freed if unreachable from roots.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const seen = new WeakSet();
const a = { n: 1 };
const b = { n: 1 };
seen.add(a);
console.log(seen.has(a));
console.log(seen.has(b));
console.log(typeof seen[Symbol.iterator]);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true
false
undefined
```

Membership is by identity, not by contents, and weak collections are not iterable because their contents depend on collection timing.
