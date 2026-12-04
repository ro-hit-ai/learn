# Pattern: tries

## 5-minute revision card

**Key rules**

- One node per prefix.
- Mark where words end.
- Lookup cost depends on word length, not dictionary size.
- Use Map for children.
- Binary tries work on numbers bit by bit.

**3 gotchas**

- Treating a prefix as a stored word.
- Plain object children can collide with built-in names.
- Memory grows with total characters.

**3 interview one-liners**

- *Why a trie?* Fast shared-prefix queries.
- *Search cost?* Length of the key.
- *Wildcard?* Try every child.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **phone keypad menu**: each letter you press narrows the branch you are in.

## Shape

```text
words: to, tea, ten
        root
         |
         t
        / \
       o*  e
          / \
         a*  n*        * = end of word
```

## Insert and look up

```js
const root = new Map();
const add = (w) => { let n = root; for (const c of w) { if (!n.has(c)) n.set(c, new Map()); n = n.get(c); } n.set('$', true); };
const walk = (w) => { let n = root; for (const c of w) { n = n.get(c); if (!n) return null; } return n; };
add('tea'); add('ten');
console.log(Boolean(walk('te')), Boolean(walk('te')?.has('$')), walk('tea').has('$'));   // -> true false true
```

## Why not plain objects

```js
const node = {};
console.log(typeof node['constructor']);   // -> function
```

## Compared with a Set

A Set answers exact membership quickly but cannot answer "which words start with this?" without scanning.

## Common mistakes

- - No end marker.
- - Collecting suggestions without a limit.
- - Deleting nodes still used by other words.
- - Recursing on every child without need.
- - Using a trie where a sorted array is enough.

## Interview questions

**1. What is a trie?**
A tree where each edge is a character and each path a prefix.

**2. Cost of insert and search?**
Proportional to the key length.

**3. Trie versus hash set?**
The trie supports prefix queries and ordered traversal at more memory.

**4. How match wildcards?**
Depth-first search trying every child at the wildcard.

**5. What is a binary trie for?**
Questions like maximum XOR over numbers.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const m = new Map([['b', 1], ['a', 2]]);
console.log([...m.keys()].join(), [...m.keys()].sort().join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
b,a a,b
```

A Map keeps insertion order; sort the keys if you need alphabetical output.
