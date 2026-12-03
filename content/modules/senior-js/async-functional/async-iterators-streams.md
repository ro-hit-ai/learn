# Async iterators and streaming data

## 5-minute revision card

**Key rules**

- An async iterator's `next()` returns a promise.
- `for await` pulls one item at a time.
- Pulling gives natural backpressure.
- Breaking out runs the generator's `finally`.
- Node readable streams are async iterable.

**3 gotchas**

- `for await` over an array of promises waits in array order.
- Parallelism needs extra code; async generators are sequential.
- Forgetting cleanup leaks connections.

**3 interview one-liners**

- *When use an async generator?* For paginated or streaming data consumed lazily.
- *What is backpressure?* The consumer limiting how fast the producer sends.
- *How stop early?* break; the iterator is closed.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

A **conveyor belt that only moves when you take an item**. The producer cannot bury you, because nothing new is made until you ask.

## Basics

```js
async function* ticks(n) {
  for (let i = 1; i <= n; i++) yield await Promise.resolve(i);
}
(async () => {
  for await (const t of ticks(3)) console.log(t);
})();
// output:
//   1
//   2
//   3
```

## Pagination without loading everything

```js
const pages = [[1, 2], [3, 4], [5]];
let requests = 0;
async function fetchPage(i) { requests++; return { items: pages[i], next: i + 1 < pages.length ? i + 1 : null }; }
async function* allItems() {
  for (let page = 0; page !== null; ) {
    const { items, next } = await fetchPage(page);
    yield* items;
    page = next;
  }
}
(async () => {
  for await (const item of allItems()) if (item === 3) break;
  console.log(requests);
})();
// output:
//   2
```

Only two pages were requested.

## Cleanup

Wrap the loop in `try/finally` to close files or cursors; `break` triggers it.

## With Node

`for await (const chunk of readableStream)` consumes a stream with backpressure handled for you.

## Common mistakes

- - Collecting everything into an array and losing the benefit.
- - Expecting concurrency from `for await`.
- - Missing `finally` for resources.
- - Swallowing errors thrown mid-iteration.
- - Mixing event listeners and iteration on the same stream.

## Interview questions

**1. What is an async iterator?**
An object whose next method returns a promise for a value and done pair; consumed with for await.

**2. Why are they good for pagination?**
Pages are requested only when needed and the consumer sees a flat sequence.

**3. How do they provide backpressure?**
The producer is suspended at yield until the consumer asks for the next item.

**4. How would you process items concurrently?**
Pull several and run a bounded pool, preserving order if required.

**5. What happens on error?**
The next call rejects, the for await loop throws, and finally blocks run.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
async function* g() {
  console.log('start');
  yield 1;
}
const it = g();
console.log('made');
it.next().then((r) => console.log(r.value, r.done));
console.log('end');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
made
start
end
1 false
```

Nothing runs until `next()`; then the body runs synchronously up to the first yield, and the promise resolves later.
