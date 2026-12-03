# Flatten

## 5-minute revision card

**Key rules**

- `flat()` defaults to depth 1.
- Recursion depth follows nesting depth.
- An explicit stack avoids stack overflow.
- Only flatten real arrays.
- Keep the original order.

**3 gotchas**

- Popping from a stack reverses order unless you correct it.
- `push(...huge)` can overflow the argument limit.
- Strings are iterable but should not be flattened.

**3 interview one-liners**

- *Time complexity?* O(n) in the total number of elements and arrays.
- *Iterative approach?* An explicit stack with depth stored beside each item.
- *Infinite depth?* Pass Infinity.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Unpacking nested boxes** onto one long table. Depth says how many layers of box you are allowed to open.

## Recursive and iterative

```js
const flat = (a, d = 1) => a.reduce((out, x) => out.concat(Array.isArray(x) && d > 0 ? flat(x, d - 1) : [x]), []);
console.log(flat([1, [2, [3, [4]]]]).length);            // -> 3
console.log(flat([1, [2, [3, [4]]]], Infinity).join());  // -> 1,2,3,4
```

Iteratively, push `[item, depth]` pairs on a stack, pop, and either expand or collect; reverse at the end.

## Deep input

```js
let deep = [1];
for (let i = 0; i < 100000; i++) deep = [deep];
const stack = [deep];
let found;
while (stack.length) {
  const x = stack.pop();
  if (Array.isArray(x)) for (const y of x) stack.push(y);
  else found = x;
}
console.log(found);   // -> 1
```

## Objects

Walking keys and joining the path gives `{ 'a.b': 1 }`. Decide explicitly how arrays and empty objects behave.

## Common mistakes

- - Using `toString` hacks that turn everything into strings.
- - Ignoring the depth argument.
- - Quadratic `concat` in hot paths.
- - Forgetting order in the iterative version.
- - No plan for cycles.

## Interview questions

**1. Implement flatten with depth.**
Iterate; if an element is an array and depth remains, recurse with depth minus one, otherwise push it.

**2. How avoid stack overflow?**
Replace recursion with an explicit stack that stores the remaining depth.

**3. How would you make it lazy?**
A generator that yields items and delegates with yield star.

**4. What about cycles?**
Track visited arrays and throw or skip.

**5. Why avoid concat in a loop?**
Each call copies, which can make the whole operation quadratic.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
console.log([1, [2, [3]]].flat().length);
console.log([[], [[]]].flat(Infinity).length);
console.log(['ab', ['cd']].flat().join('|'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3
0
ab|cd
```

One level leaves `[3]` nested. Empty arrays disappear. Strings are not arrays, so they stay whole.
