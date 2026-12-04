# Pattern: two pointers

## 5-minute revision card

**Key rules**

- Sorted input invites pointers from both ends.
- Each step must safely discard something.
- A write pointer compacts in place.
- Move the side that cannot improve.
- Watch duplicates.

**3 gotchas**

- Default sort compares numbers as text.
- Using <= or < wrongly skips or doubles the middle.
- Skipping duplicates before using the first copy.

**3 interview one-liners**

- *Why linear?* Each pointer moves at most n times.
- *In place filter?* Read and write pointers.
- *Needs order?* Usually sort first.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Two people walking toward each other** along a shelf of books sorted by price, looking for two that cost exactly your budget.

## Opposite ends

```text
[1 2 4 7 11 15]  target 15
 L            R   sum 16 > 15 -> R--
 L         R      sum 12 < 15 -> L++
```

## Read and write

```js
const a = [0, 3, 0, 5];
let w = 0;
for (const x of a) if (x !== 0) a[w++] = x;
console.log(w, a.slice(0, w).join());   // -> 2 3,5
```

## Why it is safe

If the sum is too big, the largest value cannot pair with anything at or above the smallest remaining one, so drop it.

## Sorting numbers

```js
console.log([10, 2, 1].sort().join(), [10, 2, 1].sort((x, y) => x - y).join());   // -> 1,10,2 1,2,10
```

## Common mistakes

- - Not sorting when the method needs it.
- - Losing original indices by sorting.
- - Infinite loops from pointers that never move.
- - Mishandling duplicates.
- - Using splice inside the loop.

## Interview questions

**1. When use two pointers?**
On sorted or symmetric structure where comparing two positions lets you discard one.

**2. Complexity?**
Linear after any sorting.

**3. Variants?**
Opposite ends, same direction read and write, and fast and slow.

**4. How handle duplicates in triples?**
Sort and skip equal values after using them.

**5. Why in place?**
To use constant extra memory.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let l = 0, r = 4;
const steps = [];
while (l < r) { steps.push(l + '-' + r); l++; r--; }
console.log(steps.join(' '), l === r);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0-4 1-3 true
```

With an odd length the pointers meet on the middle element, which the strict condition skips.
