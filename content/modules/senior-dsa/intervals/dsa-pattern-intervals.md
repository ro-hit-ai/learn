# Pattern: intervals

## 5-minute revision card

**Key rules**

- Decide whether touching ends overlap.
- Sort by start to merge.
- Sort by end to keep the most.
- A sweep of starts and ends counts concurrency.
- Take the max of ends when merging.

**3 gotchas**

- Replacing the end instead of taking the maximum.
- Mutating the caller's intervals.
- Processing a start before an end at the same time.

**3 interview one-liners**

- *Overlap?* Each starts before the other ends.
- *Most non-overlapping?* Earliest end first.
- *Rooms needed?* Peak concurrency.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Booking a meeting room**: lay the bookings on a timeline and see which ones collide.

## Overlap

```text
a: |-----|
b:    |-----|        overlap: a.start < b.end && b.start < a.end
c:             |--|  no overlap with a
```

## Merge

```js
const list = [[5, 7], [1, 4], [2, 3]].sort((a, b) => a[0] - b[0]);
const out = [list[0].slice()];
for (const [s, e] of list.slice(1)) s <= out.at(-1)[1] ? (out.at(-1)[1] = Math.max(out.at(-1)[1], e)) : out.push([s, e]);
console.log(JSON.stringify(out));   // -> [[1,4],[5,7]]
```

## Sweep

```js
const events = [[1, 1], [4, -1], [2, 1], [3, -1]].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
let now = 0, peak = 0;
for (const [, d] of events) peak = Math.max(peak, (now += d));
console.log(peak);   // -> 2
```

Sorting ends (-1) first at equal times treats touching meetings as not overlapping.

## Greedy

Choosing the interval that ends earliest leaves the most room for the rest.

## Common mistakes

- - Not sorting first.
- - Ambiguity about closed or half-open ends.
- - Comparing only with the previous original interval.
- - Choosing by shortest length.
- - Forgetting empty input.

## Interview questions

**1. How test overlap?**
Each interval starts before the other ends.

**2. How merge intervals?**
Sort by start and extend the last merged one while they overlap.

**3. Minimum rooms?**
The maximum number active at once, via a sweep or a min-heap of end times.

**4. Maximum non-overlapping set?**
Greedy by earliest end.

**5. Complexity?**
Sorting dominates at n log n.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = [[1, 10], [2, 3]];
let end = a[0][1];
end = a[1][1];
console.log(end, Math.max(a[0][1], a[1][1]));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 10
```

Overwriting the end shrinks the merged interval when one contains another.
