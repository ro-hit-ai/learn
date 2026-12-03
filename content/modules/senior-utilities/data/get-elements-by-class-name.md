# getElementsByClassName

## 5-minute revision card

**Key rules**

- Traverse in document order: node, then children.
- A class attribute is a space-separated set.
- All requested classes must be present.
- The root itself is not included.
- The real method returns a live collection.

**3 gotchas**

- `includes` on the raw string matches substrings.
- Extra spaces create empty class names.
- Breadth-first traversal gives the wrong order.

**3 interview one-liners**

- *Traversal order?* Pre-order depth-first.
- *Live vs static?* A live collection reflects later DOM changes.
- *Complexity?* O(n) nodes.

---

**Track:** Senior · **Level:** CORE. The exercise runs in a worker without a DOM, so a plain object tree stands in for elements: `{ tag, className, children }`.

## Mental model

Reading a **family tree aloud**: a person, then all their descendants, then the next sibling.

## Class matching

```js
const cls = '  btn btn-primary ';
console.log(cls.includes('primary'));                      // -> true
console.log(cls.split(/\s+/).filter(Boolean).join('|'));   // -> btn|btn-primary
console.log(new Set(cls.split(/\s+/)).has('primary'));     // -> false
```

## Pre-order

```text
      A
    /   \
   B     E
  / \
 C   D        order: B C D E (root excluded)
```

## In a real browser

`element.querySelectorAll('.a.b')` returns a static list; `getElementsByClassName('a b')` returns a live one.

## Common mistakes

- - Substring matching on class names.
- - Including the root.
- - Using a queue and losing document order.
- - Not handling missing children.
- - Requiring any class instead of all.

## Interview questions

**1. Implement getElementsByClassName.**
Split the query into class names, walk descendants depth-first in order, and collect nodes whose class set contains all of them.

**2. How avoid recursion limits?**
Use an explicit stack, pushing children in reverse to keep order.

**3. What is a live collection?**
One that updates as the DOM changes, so looping while removing elements can skip items.

**4. How would you support a tag and class selector?**
Parse the selector once, then test both conditions at each node.

**5. What is the cost of repeated queries?**
Each traversal is linear unless the engine caches; cache references or delegate events.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const items = ['x', 'x', 'x'];
for (let i = 0; i < items.length; i++) items.splice(i, 1);
console.log(items.length);
const s = new Set('a  b'.split(' '));
console.log(s.size);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1
3
```

Removing while indexing forward skips elements, which is what happens with live collections. Two spaces create an empty string member.
