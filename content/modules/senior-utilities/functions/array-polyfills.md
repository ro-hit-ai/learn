# Array method polyfills

## 5-minute revision card

**Key rules**

- Callbacks receive value, index and the array.
- `map` and `filter` accept a `thisArg`.
- Holes are skipped.
- Empty `reduce` without an initial value throws a TypeError.
- Read the length once, before iterating.

**3 gotchas**

- Using `initial === undefined` to detect a missing initial value is wrong.
- `map` preserves holes; `filter` compacts.
- Adding to the array during iteration must not extend the loop.

**3 interview one-liners**

- *How detect a missing initial value?* Check arguments.length.
- *What do holes do?* The callback is not called for them.
- *Why not extend prototypes?* Clashes with other code and future standards.

---

**Track:** Senior · **Level:** CORE. A test of how precisely you know the built-ins.

## Mental model

You are writing the **official manual** for each machine: which items it touches, what it hands the callback, and what it does when the belt is empty. Interviewers poke the edges.

## Holes

```js
const sparse = [1, , 3];
let calls = 0;
const out = sparse.map((x) => { calls++; return x * 2; });
console.log(calls);          // -> 2
console.log(1 in out);       // -> false
console.log(sparse.filter(() => true).length);  // -> 2
```

## reduce edge cases

```js
console.log([5].reduce((a, b) => a + b));          // -> 5
try { [].reduce((a) => a); } catch (e) { console.log(e.name); }   // -> TypeError
console.log([].reduce((a) => a, undefined));       // -> undefined
```

## Skeleton

Convert to an object, take `length >>> 0` once, loop, and test `i in array` before calling the callback with `callback.call(thisArg, array[i], i, array)`.

## Common mistakes

- - Calling the callback for holes.
- - Wrong handling of an explicit `undefined` initial value.
- - Forgetting `thisArg`.
- - Not validating that the callback is a function.
- - Mutating the source.

## Interview questions

**1. Implement map.**
Allocate an array of the same length, loop once over the original length, skip missing indexes, and call the callback with thisArg, value, index and array.

**2. How does reduce pick its first accumulator?**
The initial value if provided; otherwise the first present element, throwing if there is none.

**3. Why check in rather than comparing to undefined?**
An element can legitimately be undefined; a hole is a missing property.

**4. Is it safe to add to Array.prototype?**
Generally no, because it affects all arrays and may conflict with future language features.

**5. What is the complexity?**
O(n) time; map and filter allocate O(n), reduce O(1) beyond the accumulator.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = [1, 2, 3];
const r = a.map((x) => { a.push(x); return x; });
console.log(r.length, a.length);
console.log(['a', 'b'].reduce((acc, x, i) => acc + i + x, ''));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 6
0a1b
```

`map` fixes the length before it starts. With an initial value, `reduce` begins at index 0.
