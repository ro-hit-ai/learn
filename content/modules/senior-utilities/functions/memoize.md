# Memoize

## 5-minute revision card

**Key rules**

- Memoize only pure functions.
- The cache key decides correctness.
- Use `has`, not truthiness, to test for a hit.
- Do not keep rejected promises.
- Every cache needs a bound or weak keys.

**3 gotchas**

- `JSON.stringify` keys confuse `undefined`, functions and key order.
- Cached `0` or `undefined` looks like a miss with a truthiness check.
- Methods need `this` as part of the thought.

**3 interview one-liners**

- *What does memoization trade?* Memory for time.
- *How share in-flight requests?* Cache the promise.
- *When not to?* Cheap or impure functions, or unbounded inputs.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **librarian's index card box**: before researching a question again, check the card. The hard part is deciding when two questions are "the same", and when to throw cards away.

## Keys

```js
function memoize(fn, key = (x) => x) {
  const cache = new Map();
  return (...args) => {
    const k = key(...args);
    if (!cache.has(k)) cache.set(k, fn(...args));
    return cache.get(k);
  };
}
let calls = 0;
const slow = memoize((n) => { calls++; return n * 2; });
console.log(slow(0), slow(0), calls);   // -> 0 0 1
console.log(JSON.stringify([undefined]), JSON.stringify([null]));  // -> [null] [null]
```

## Async

Cache the **promise**, so concurrent callers share one operation, and delete it if it rejects.

## Bounds

LRU or TTL eviction, or `WeakMap` when the key is an object.

## Common mistakes

- - Using only the first argument as the key without saying so.
- - Caching errors for ever.
- - Memoizing functions that read changing state.
- - Unbounded growth from user input.
- - Expecting object arguments with equal content to hit the cache.

## Interview questions

**1. Implement memoize.**
A Map from a key derived from arguments to results, checked with has, with an optional resolver for multiple or complex arguments.

**2. How memoize recursive functions?**
The recursive calls must go through the memoized reference.

**3. How handle async functions?**
Store the promise and evict on rejection so failures can be retried.

**4. What invalidation strategies exist?**
Time to live, size limits, explicit deletion and versioned keys.

**5. When is memoization harmful?**
When hit rates are low or values are large, so it costs memory for nothing.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const memo = (fn) => { const c = {}; return (x) => c[x] ?? (c[x] = fn(x)); };
let n = 0;
const f = memo((x) => { n++; return x === 'u' ? undefined : x; });
f('u'); f('u');
f(1); f('1');
console.log(n);
console.log(f('1'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
1
```

`undefined` is never treated as cached, so `'u'` runs twice. Object keys are strings, so `1` and `'1'` collide and the number is returned.
