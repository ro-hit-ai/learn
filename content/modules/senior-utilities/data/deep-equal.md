# Deep equal

## 5-minute revision card

**Key rules**

- Define the semantics first.
- `Object.is` treats NaN as equal to NaN.
- Compare types before contents.
- Compare key counts, then each key.
- Remember visited pairs to handle cycles.

**3 gotchas**

- `{ a: undefined }` and `{}` have different keys.
- An array and an object with the same keys are not equal.
- Dates have no own keys, so a key comparison calls them all equal.

**3 interview one-liners**

- *NaN === NaN?* false, but Object.is says true.
- *Fast path?* Identical values return true immediately.
- *Complexity?* O(n) over the compared structure.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Two **blueprints compared line by line**: same kind of drawing, same set of labels, and the same content under every label.

## Sameness

```js
console.log(NaN === NaN, Object.is(NaN, NaN));   // -> false true
console.log(0 === -0, Object.is(0, -0));         // -> true false
console.log(Object.keys(new Date()).length);     // -> 0
```

## Order of checks

```text
same value?        -> true
either not object? -> false
different kind?    -> false
special types      -> compare their contents
keys               -> same count, each present and equal
```

## Cycles

Keep a `Map` of pairs being compared; if you meet the same pair again, assume it is equal and let the other branches decide.

## Common mistakes

- - Using `JSON.stringify` comparison.
- - Ignoring key presence versus undefined.
- - Treating arrays like objects.
- - Forgetting dates and maps.
- - Infinite recursion on cycles.

## Interview questions

**1. Implement isEqual.**
Check identity with Object.is, reject non-objects and differing types, special-case dates, maps and sets, then compare keys recursively.

**2. How do you compare sets?**
Same size, and every element present; for object elements you need a deeper and costlier match.

**3. How handle cycles?**
Track visited pairs and return true when a pair repeats.

**4. Why is JSON comparison wrong?**
Key order matters, and undefined, functions, NaN and dates are distorted.

**5. Why do React and others use shallow equality?**
It is cheap, and immutable updates make reference checks sufficient.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
console.log(JSON.stringify({ a: 1, b: 2 }) === JSON.stringify({ b: 2, a: 1 }));
console.log(JSON.stringify([NaN]) === JSON.stringify([null]));
console.log([1, 2] == '1,2');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
false
true
true
```

Key order changes the string; NaN serialises as null; loose equality converts the array to a string.
