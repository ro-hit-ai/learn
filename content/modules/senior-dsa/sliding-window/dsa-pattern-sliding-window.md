# Pattern: sliding window

## 5-minute revision card

**Key rules**

- Window problems ask about contiguous runs.
- Extend the right edge every step.
- Shrink the left edge while the window is invalid.
- Update state incrementally.
- Record the answer at the right moment.

**3 gotchas**

- Recomputing the window from scratch.
- Shrinking with if when while is needed.
- Negative numbers break sum-based shrinking.

**3 interview one-liners**

- *Longest valid?* Shrink while invalid, then record.
- *Shortest valid?* While valid, record then shrink.
- *Why linear?* Each index enters and leaves once.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **stretchy frame sliding over a film strip**: pull the right side forward, drag the left side when the picture breaks the rule.

## Template

```text
left = 0
for right in 0..n-1:
    add a[right]
    while window invalid: remove a[left]; left++
    update best with right-left+1
```

## Fixed size

```js
const a = [2, 1, 5, 1, 3];
let sum = 0, best = 0;
for (let r = 0; r < a.length; r++) {
  sum += a[r];
  if (r >= 3) sum -= a[r - 3];
  if (r >= 2) best = Math.max(best, sum);
}
console.log(best);   // -> 9
```

## Variable size

```js
const s = 'aabcc';
const seen = new Map();
let left = 0, best = 0;
for (let r = 0; r < s.length; r++) {
  seen.set(s[r], (seen.get(s[r]) ?? 0) + 1);
  while (seen.size > 2) { const c = s[left++]; seen.set(c, seen.get(c) - 1); if (!seen.get(c)) seen.delete(c); }
  best = Math.max(best, r - left + 1);
}
console.log(best);   // -> 3
```

## Common mistakes

- - Leaving zero counts in the map.
- - Off-by-one length.
- - Applying to non-contiguous problems.
- - Assuming monotonicity that is not there.
- - Updating the answer while invalid.

## Interview questions

**1. How spot a sliding window problem?**
It asks for a best or counted contiguous segment under a condition that changes predictably as the window grows.

**2. Complexity?**
Linear, since both edges only move forward.

**3. When does it fail?**
When growing the window does not move the condition in one direction, as with negative sums.

**4. What state is kept?**
Counts, sums or a deque of candidates.

**5. Fixed versus variable?**
Fixed slides both edges together; variable adjusts the left by the condition.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const m = new Map([['a', 1]]);
m.set('a', m.get('a') - 1);
console.log(m.size, m.get('a'), m.has('a'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 0 true
```

A zero count still occupies a key. Delete it when counting distinct items.
