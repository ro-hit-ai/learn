# Pattern: binary search

## 5-minute revision card

**Key rules**

- It needs a condition that flips once.
- Learn one half-open template well.
- State what lo and hi guarantee.
- Every step must shrink the range.
- You can search over answers, not only arrays.

**3 gotchas**

- mid rounding down with lo = mid loops forever.
- Forgetting that the answer may be one past the end.
- Using bit shifts on very large ranges.

**3 interview one-liners**

- *Lower bound?* First index not less than the target.
- *Steps?* About log base 2 of n.
- *Search on answer?* Binary search the smallest value that is feasible.

---

**Track:** Senior · **Level:** CORE.

## Mental model

The **number guessing game**: each "higher" or "lower" halves what remains.

## One template

```text
lo = 0, hi = n            answer in [lo, hi]
while lo < hi:
    mid = floor((lo+hi)/2)
    if ok(mid): hi = mid
    else:       lo = mid + 1
return lo                 first index where ok is true
```

## Lower bound

```js
function lower(a, x) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; a[m] >= x ? (hi = m) : (lo = m + 1); } return lo; }
console.log(lower([1, 3, 3, 7], 3), lower([1, 3, 3, 7], 4), lower([1, 3, 3, 7], 9));   // -> 1 3 4
```

## On the answer

```js
const days = (cap) => { let d = 1, load = 0; for (const w of [3, 2, 2, 4]) { if (load + w > cap) { d++; load = 0; } load += w; } return d; };
console.log([4, 5, 6, 7].map(days).join());   // -> 3,3,2,2
```

The result only falls as capacity grows, so it can be searched.

## Large numbers

```js
console.log((2 ** 31 + 2) >> 1 < 0, Math.floor((2 ** 31 + 2) / 2));   // -> true 1073741825
```

## Common mistakes

- - Mixing closed and half-open styles.
- - Not handling empty input.
- - Searching unsorted data.
- - Wrong bounds for answer search.
- - Returning mid early and missing the first occurrence.

## Interview questions

**1. Requirement for binary search?**
A monotonic predicate over an ordered range.

**2. How find first and last occurrence?**
Lower bound of the target and lower bound of the next value, minus one.

**3. What is searching on the answer?**
Binary searching a numeric answer using a feasibility check.

**4. Complexity?**
Logarithmic steps times the cost of the check.

**5. How avoid infinite loops?**
Make sure each branch strictly shrinks the range.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let lo = 0, hi = 1, steps = 0;
while (lo < hi && steps < 5) { const mid = Math.floor((lo + hi) / 2); lo = mid; steps++; }
console.log(lo, steps);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 5
```

With two candidates `mid` equals `lo`, so assigning `lo = mid` never progresses. Use `mid + 1`, or round up.
