# Streams and backpressure

## 5-minute revision card

**Key rules**

- Process data in chunks.
- write returning false means wait for drain.
- Use pipeline, not bare pipe.
- A chunk boundary can fall anywhere.
- Transforms flush their leftover at the end.

**3 gotchas**

- pipe does not forward errors or destroy the other streams.
- Ignoring backpressure moves the whole file into memory.
- Multibyte characters can be split across chunks.

**3 interview one-liners**

- *Four types?* Readable, writable, duplex, transform.
- *highWaterMark?* A threshold for buffering, not a hard limit.
- *Easiest consumption?* for await over a readable.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Pouring through a funnel**: if you pour faster than it drains, it overflows. `false` from `write` means stop pouring until it says it has drained.

## Flow

```text
Readable --> Transform --> Writable
   ^                          |
   +------- backpressure -----+
```

## pipeline

```js
const { Readable, Transform, Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const upper = new Transform({ transform(chunk, _enc, done) { done(null, chunk.toString().toUpperCase()); } });
let result = '';
const sink = new Writable({ write(chunk, _enc, done) { result += chunk; done(); } });

pipeline(Readable.from(['a', 'b', 'c']), upper, sink).then(() => console.log(result));
// output:
//   ABC
```

## The signal

```js
const { Writable } = require('node:stream');
const slow = new Writable({ highWaterMark: 4, write(c, e, done) { setTimeout(done, 5); } });
console.log(slow.write('ab'), slow.write('cdef'));
slow.once('drain', () => console.log('drained'));
// output:
//   true false
//   drained
```

## Chunks are not lines

Keep the unfinished tail, prepend it to the next chunk and emit it in `flush`. Use `setEncoding` or `StringDecoder` for text.

## Common mistakes

- - readFile for huge files.
- - Adding data listeners and then expecting backpressure automatically.
- - No error handling.
- - Splitting each chunk by newline without a remainder.
- - Forgetting to end the writable.

## Interview questions

**1. What is backpressure?**
A slow consumer signalling the producer to pause so buffers stay bounded.

**2. Why pipeline over pipe?**
It propagates errors, cleans up all streams and can be awaited.

**3. When use streams?**
Large or unbounded data, or when you can begin responding before all input arrives.

**4. What is object mode?**
Streams carrying values rather than bytes, with highWaterMark counting objects.

**5. How cancel a pipeline?**
Pass an AbortSignal.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const { Readable } = require('node:stream');
(async () => {
  const parts = [];
  for await (const c of Readable.from(['ab', 'cd'])) parts.push(c);
  console.log(parts.length, parts.join('|'));
})();
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 ab|cd
```

`Readable.from` an array yields each element as its own chunk in object mode.
