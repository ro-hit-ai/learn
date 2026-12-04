# Pattern: heaps and priority queues

## 5-minute revision card

**Key rules**

- JavaScript has no built-in heap, so know how to write one.
- The root is the best item.
- For top K largest keep a small min-heap.
- Push and pop are logarithmic.
- Two heaps give a running median.

**3 gotchas**

- A heap is not fully sorted.
- Using the wrong heap direction for top K.
- Re-sorting an array on every insert.

**3 interview one-liners**

- *Next best repeatedly?* Heap.
- *Top K cost?* n log k.
- *Children of i?* 2i+1 and 2i+2.

---

**Track:** Senior · **Level:** CORE. Keep your heap class: later exercises expect you to write it again from memory.

## Mental model

An **emergency room**: whoever is most urgent is seen next, whatever the arrival order.

## Array layout

```text
index   0 1 2 3 4 5        0
value   1 3 2 7 4 5      /   \
parent(i) = (i-1)>>1    3     2
                       / \   /
                      7   4 5
```

## A compact heap

```js
class Heap {
  a = [];
  constructor(cmp = (x, y) => x - y) { this.cmp = cmp; }
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(v) {
    const a = this.a; a.push(v);
    for (let i = a.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (this.cmp(a[i], a[p]) >= 0) break;
      [a[i], a[p]] = [a[p], a[i]]; i = p;
    }
  }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && this.cmp(a[c], a[m]) < 0) m = c;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]]; i = m;
      }
    }
    return top;
  }
}
const h = new Heap();
[5, 1, 4, 2].forEach((x) => h.push(x));
console.log(h.peek(), h.pop(), h.pop(), h.size);   // -> 1 1 2 2
```

## Max-heap

Pass `(x, y) => y - x` as the comparator.

## Top K

Keep K items in a min-heap; when it grows past K, remove the smallest.

## Common mistakes

- - Forgetting the empty case in pop.
- - Comparator sign errors.
- - Assuming the array is sorted.
- - Storing only values when you need ids too.
- - Using a heap when one scan is enough.

## Interview questions

**1. Heap operations and costs?**
Push and pop are logarithmic; peek is constant.

**2. How find the K largest?**
A min-heap of size K.

**3. How keep a running median?**
A max-heap for the lower half and a min-heap for the upper, kept balanced.

**4. Heap versus sorted array?**
Sorted arrays insert in linear time; heaps in logarithmic time.

**5. Where used?**
Scheduling, merging sorted streams and Dijkstra.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = [1, 3, 2, 7, 4];
const ok = a.every((v, i) => i === 0 || a[(i - 1) >> 1] <= v);
console.log(ok, a.join() === [...a].sort((x, y) => x - y).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false
```

Every parent is no larger than its children, which is all a heap promises.
