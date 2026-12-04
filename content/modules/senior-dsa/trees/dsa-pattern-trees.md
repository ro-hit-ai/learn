# Pattern: trees

## 5-minute revision card

**Key rules**

- Define what the function returns for a subtree.
- Handle the empty tree first.
- Level questions need a queue.
- In a BST, in-order gives sorted values.
- Pass limits down, pass results up.

**3 gotchas**

- Checking only parent and child does not validate a BST.
- shift on a large queue is slow.
- Very deep trees can overflow recursion.

**3 interview one-liners**

- *DFS orders?* Pre, in and post.
- *BFS uses?* A queue.
- *Depth?* One plus the larger child depth.

---

**Track:** Senior · **Level:** CORE. Exercises provide `TreeNode`, `buildTree` (level order with null) helpers.

## Mental model

A **manager asking each team**: every node asks its two reports for an answer and combines them.

## Traversals

```text
        4
      /   \
     2     6
    / \
   1   3
pre   4 2 1 3 6
in    1 2 3 4 6
post  1 3 2 6 4
level 4 | 2 6 | 1 3
```

## Return upward

```js
const t = { v: 1, l: { v: 2, l: null, r: null }, r: null };
const sum = (n) => (n ? n.v + sum(n.l) + sum(n.r) : 0);
console.log(sum(t));   // -> 3
```

## Level by level

```js
const root = { v: 1, kids: [{ v: 2, kids: [] }, { v: 3, kids: [] }] };
let level = [root];
const out = [];
while (level.length) { out.push(level.map((n) => n.v).join('+')); level = level.flatMap((n) => n.kids); }
console.log(out.join(' | '));   // -> 1 | 2+3
```

## Common mistakes

- - Forgetting the null case.
- - Using a global result and not resetting it.
- - Confusing depth in nodes and in edges.
- - Ignoring BST bounds.
- - Mixing traversal order.

## Interview questions

**1. DFS versus BFS?**
DFS goes deep using recursion or a stack; BFS visits by distance using a queue.

**2. How validate a BST?**
Pass allowed bounds down each branch.

**3. Complexity of traversal?**
Linear in nodes, space proportional to height or width.

**4. What is a balanced tree?**
Subtree heights differ by at most one at every node.

**5. How find a lowest common ancestor?**
Return found targets upward; the node receiving both is the answer.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const out = [];
const walk = (n) => { if (!n) return; walk(n.l); out.push(n.v); walk(n.r); };
walk({ v: 2, l: { v: 1 }, r: { v: 3, l: { v: 5 } } });
console.log(out.join(''));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1253
```

In-order visits left, node, right. The output is not sorted, so this is not a valid search tree.
