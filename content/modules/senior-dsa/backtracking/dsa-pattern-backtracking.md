# Pattern: recursion and backtracking

## 5-minute revision card

**Key rules**

- Choose, explore, unchoose.
- Copy the path when saving it.
- Have a clear base case.
- Prune as soon as a branch cannot succeed.
- Sort first to skip duplicate choices.

**3 gotchas**

- Saving the same array reference repeatedly.
- Forgetting to undo marks.
- Skipping duplicates across depth instead of within one level.

**3 interview one-liners**

- *Subsets count?* 2 to the n.
- *Permutations count?* n factorial.
- *Pruning?* Abandon hopeless branches early.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Walking a **maze with a ball of string**: go forward, hit a wall, rewind to the last fork, try another way.

## Decision tree

```text
subsets of [1,2]
            []
       /          \
   take 1        skip 1
   /    \        /    \
 [1,2]  [1]    [2]    []
```

## Template

```js
const out = [], path = [];
const go = (i) => {
  if (i === 2) { out.push([...path]); return; }
  path.push(i); go(i + 1); path.pop();
  go(i + 1);
};
go(0);
console.log(JSON.stringify(out));   // -> [[0,1],[0],[1],[]]
```

## Skipping duplicates

```js
const a = [1, 1, 2], res = [], p = [];
const dfs = (s) => { res.push(p.join('')); for (let i = s; i < a.length; i++) { if (i > s && a[i] === a[i - 1]) continue; p.push(a[i]); dfs(i + 1); p.pop(); } };
dfs(0);
console.log(res.length);   // -> 6
```

## Cost

Output itself is exponential, so state complexity in terms of the number of results.

## Common mistakes

- - Missing base case.
- - Mutating shared state without restoring.
- - Pruning that removes valid answers.
- - Generating then filtering when you could avoid generating.
- - Deep recursion on large input.

## Interview questions

**1. What is backtracking?**
Depth-first search over choices that undoes each choice after exploring it.

**2. How avoid duplicate subsets?**
Sort, and skip an equal value at the same depth.

**3. How speed it up?**
Prune with constraints and order choices well.

**4. Subsets versus permutations?**
Order does not matter in the first and does in the second.

**5. Why copy the path?**
It keeps changing after being saved.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const res = [], p = [];
p.push(1); res.push(p); p.push(2); res.push([...p]); p.pop(); p.pop();
console.log(JSON.stringify(res));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
[[],[1,2]]
```

The first entry is the live array, which was emptied afterwards. The second is a copy.
