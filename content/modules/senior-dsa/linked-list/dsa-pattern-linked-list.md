# Pattern: linked lists

## 5-minute revision card

**Key rules**

- Save next before changing it.
- A dummy head removes special cases.
- Fast and slow pointers find middles and cycles.
- Draw the pointers before and after.
- Test empty and single node lists.

**3 gotchas**

- Losing the rest of the list.
- Leaving an old link that creates a cycle.
- Dereferencing null at the end.

**3 interview one-liners**

- *Middle?* Slow moves one, fast moves two.
- *Cycle?* Fast eventually meets slow.
- *Why dummy?* The head becomes an ordinary node.

---

**Track:** Senior · **Level:** CORE. The exercises provide `ListNode`, `fromArray` and `toArray` helpers.

## Mental model

A **treasure hunt**: each clue knows only where the next one is.

## Reverse step

```text
prev <- cur    nxt -> ...
1) nxt = cur.next
2) cur.next = prev
3) prev = cur; cur = nxt
```

## Walking

```js
const list = { val: 1, next: { val: 2, next: { val: 3, next: null } } };
const out = [];
for (let n = list; n; n = n.next) out.push(n.val);
console.log(out.join());   // -> 1,2,3
```

## Dummy head

```js
let head = { val: 5, next: { val: 6, next: null } };
const dummy = { next: head };
for (let p = dummy; p.next; ) p.next.val === 5 ? (p.next = p.next.next) : (p = p.next);
console.log(dummy.next.val);   // -> 6
```

## Common mistakes

- - Returning the old head after changing it.
- - Moving fast without checking fast.next.
- - Copying values instead of nodes when identity matters.
- - Not terminating a split list.
- - Using extra arrays when constant space is asked.

## Interview questions

**1. Array versus linked list?**
Arrays index instantly; lists insert and remove at a known node instantly.

**2. How detect a cycle in constant space?**
Floyd's fast and slow pointers.

**3. How find the cycle start?**
After they meet, advance one pointer from the head and one from the meeting point at equal speed.

**4. Why a dummy node?**
It unifies operations on the head with those elsewhere.

**5. Reverse in constant space?**
Walk once, redirecting each next to the previous node.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = { v: 1, next: null };
const b = { v: 2, next: a };
let cur = b;
cur = cur.next;
cur.v = 9;
console.log(b.next.v, a.v, cur === a);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
9 9 true
```

Pointers are references: `cur` and `b.next` are the same object as `a`.
