# Pattern: stacks and monotonic stacks

## 5-minute revision card

**Key rules**

- Last in, first out.
- Nesting and undoing suggest a stack.
- For next greater or smaller, keep indices in order.
- Each item is pushed and popped once.
- Check for an empty stack.

**3 gotchas**

- Popping an empty array gives undefined silently.
- Storing values when you need distances.
- Operand order matters for subtraction and division.

**3 interview one-liners**

- *Monotonic stack?* Pop everything the new item beats.
- *Cost?* Amortised constant per item.
- *Store what?* Usually indices.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **stack of plates**: you can only take the top one, which is exactly what nested brackets need.

## Brackets

```text
read ( push   read [ push   read ] pop must be [   ...end: empty
```

## Monotonic

```js
const t = [3, 1, 2, 5];
const next = new Array(t.length).fill(-1);
const st = [];
t.forEach((v, i) => { while (st.length && t[st.at(-1)] < v) next[st.pop()] = v; st.push(i); });
console.log(next.join());   // -> 5,2,5,-1
```

## Amortised cost

The inner `while` looks quadratic, but each index can be popped only once.

## Empty pop

```js
const s = [];
console.log(s.pop(), s.at(-1), s.length);   // -> undefined undefined 0
```

## Common mistakes

- - Forgetting leftovers after the loop.
- - Comparing the wrong way for ties.
- - Using shift as a stack operation.
- - Deep recursion on huge input.
- - Not truncating division as asked.

## Interview questions

**1. Where do stacks appear?**
Parsing, matching, undo, depth-first traversal and next-greater problems.

**2. What is a monotonic stack?**
A stack kept increasing or decreasing so each new element resolves those it beats.

**3. Why is it linear?**
Each element enters and leaves once.

**4. Min stack idea?**
Store the current minimum alongside each element.

**5. Queue from stacks?**
Pour an input stack into an output stack when the output is empty.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const st = [10, 2];
const b = st.pop(), a = st.pop();
console.log(a / b, b / a);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
5 0.2
```

The first pop is the right operand. Reversing them changes the result.
