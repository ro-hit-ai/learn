# Buffers

## 5-minute revision card

**Key rules**

- A Buffer is bytes, not characters.
- subarray shares memory.
- allocUnsafe must be fully overwritten.
- Agree on encoding and byte order.
- Measure byte length for protocols.

**3 gotchas**

- String length differs from byte length.
- Modifying a slice changes the original.
- TCP gives a byte stream, not your messages.

**3 interview one-liners**

- *Default encoding?* UTF-8.
- *BE and LE?* Which end of a number is stored first.
- *Safe allocation?* Buffer.alloc, zero filled.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **row of numbered pigeonholes**, each holding 0 to 255. Text is only an agreement about how to read them.

## Bytes and text

```js
const b = Buffer.from('é!');
console.log('é!'.length, b.length, b.toString('hex'));   // -> 2 3 c3a921
console.log(Buffer.from('hi').toString('base64'));   // -> aGk=
```

## Views

```js
const a = Buffer.from([1, 2, 3, 4]);
const view = a.subarray(1, 3);
const copy = Buffer.from(view);
view[0] = 9;
console.log(a[1], copy[0]);   // -> 9 2
```

## Framing

```text
| length (4 bytes, big endian) | payload ... | length | payload ...
```

Read the length, wait until that many bytes have arrived, slice the message, repeat.

## Numbers

```js
const h = Buffer.alloc(4);
h.writeUInt32BE(258);
console.log(h.join(), h.readUInt32BE());   // -> 0,0,1,2 258
```

## Common mistakes

- - Concatenating buffers as strings.
- - Assuming one read is one message.
- - Using allocUnsafe and sending leftovers.
- - No maximum frame size.
- - Comparing secrets with equals instead of a timing-safe compare.

## Interview questions

**1. What is a Buffer?**
A fixed-length byte array, a subclass of Uint8Array with encoding helpers.

**2. slice or subarray?**
Both give views on the same memory in Node; copy explicitly when needed.

**3. Why length-prefix messages?**
Streams do not preserve message boundaries.

**4. Risk of allocUnsafe?**
It may contain old memory that could leak if not overwritten.

**5. Why limit frame size?**
A hostile length would make you buffer without bound.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const s = '€5';
console.log(s.length, Buffer.byteLength(s));
console.log(Buffer.from(s).subarray(0, 1).toString() === '€');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 4
false
```

The euro sign takes three bytes in UTF-8; one byte of it is not a valid character.
