# Pattern: dynamic programming

## 5-minute revision card

**Key rules**

- Say in words what dp[i] means.
- Find the last choice made.
- Set base cases carefully.
- Check the order of filling.
- Optimise memory only after it works.

**3 gotchas**

- Greedy choices often fail where DP is needed.
- Looping the wrong direction reuses an item.
- Initialising impossible states with zero.

**3 interview one-liners**

- *When DP?* Overlapping subproblems with optimal substructure.
- *Top-down?* Recursion plus a cache.
- *Bottom-up?* Fill a table in dependency order.

---

**Track:** Senior · **Level:** STRETCH in places. Do not skip the written state definition.

## Mental model

**Filling in a spreadsheet** where each cell is computed from cells you already have.

## Five questions

```text
1 state    what does dp[i] mean?
2 choice   what was the last step?
3 formula  combine smaller states
4 base     smallest answers
5 order    smaller before larger
```

## From recursion to table

```js
const memo = new Map();
const ways = (n) => { if (n <= 1) return 1; if (!memo.has(n)) memo.set(n, ways(n - 1) + ways(n - 2)); return memo.get(n); };
let a = 1, b = 1;
for (let i = 2; i <= 10; i++) [a, b] = [b, a + b];
console.log(ways(10), b);   // -> 89 89
```

## Greedy can fail

```js
const coins = [1, 3, 4];
const dp = [0];
for (let s = 1; s <= 6; s++) dp[s] = Math.min(...coins.filter((c) => c <= s).map((c) => dp[s - c] + 1));
console.log(dp[6]);   // -> 2
```

Taking the largest coin first would use three coins: 4, 1, 1.

## Direction matters

```js
const once = [true, false, false, false, false];
for (let s = 4; s >= 2; s--) once[s] ||= once[s - 2];
const many = [true, false, false, false, false];
for (let s = 2; s <= 4; s++) many[s] ||= many[s - 2];
console.log(once[4], many[4]);   // -> false true
```

Downward uses each item once; upward allows reuse.

## Common mistakes

- - Vague state definitions.
- - Wrong base case for zero.
- - Returning the last cell when the answer is a maximum over all.
- - Exponential recursion without a cache.
- - Building keys that collide.

## Interview questions

**1. How recognise DP?**
Counting, optimising or deciding feasibility where choices lead to repeated subproblems.

**2. Memoisation versus tabulation?**
Memoisation computes only needed states recursively; tabulation fills in order without recursion.

**3. How reduce space?**
Keep only the previous rows or values the formula uses.

**4. Complexity?**
Number of states times work per state.

**5. Why not greedy?**
A locally best choice can block a better overall answer.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const f = (n, memo = {}) => (n < 2 ? n : (memo[n] ??= f(n - 1, memo) + f(n - 2, memo)));
const m = {};
console.log(f(6, m), Object.keys(m).length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
8 5
```

Each state from 2 to 6 is computed once and cached.
