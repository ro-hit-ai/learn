# Back-of-envelope estimation

## 5-minute revision card

**Key rules**

- State assumptions aloud.
- A day is about 100,000 seconds.
- Estimate average, then apply a peak factor.
- Round hard; keep one or two digits.
- End with what the number changes in the design.

**3 gotchas**

- Mixing bits and bytes.
- Forgetting replicas and indexes in storage.
- Designing for the average when peaks are far higher.

**3 interview one-liners**

- *1 million per day?* About 12 per second.
- *Read-heavy?* Many more reads than writes, so cache and replicate.
- *Why estimate?* To rule designs in or out.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Fermi estimation**: you do not count the grains; you measure a cup and multiply. The goal is the right order of magnitude.

## Handy sizes

```text
seconds/day      86,400  (~1e5)
KB  MB  GB  TB   1e3  1e6  1e9  1e12
memory read      ~100 ns
SSD read         ~100 us
cross-continent  ~100 ms
```

## A worked example

10 million daily users each read 20 items and write 2 items of 1 KB.

```js
const users = 10_000_000;
const reads = users * 20, writes = users * 2;
console.log(Math.round(reads / 86400));    // -> 2315
console.log(Math.round(writes / 86400));   // -> 231
console.log((writes * 1000) / 1e9);        // -> 20
console.log((writes * 1000 * 365 * 3) / 1e12);   // -> 21.9
```

About 2,300 reads and 230 writes per second on average (perhaps 7,000 and 700 at a 3x peak); 20 GB a day; about 22 TB in three years of raw data, near 66 TB with three copies. Conclusion: reads need caching, and storage will need partitioning.

## Cache sizing

If 20% of a day's items get most reads, cache that share and check it fits in memory.

## Bandwidth

```text
2,300 reads/s x 20 KB response = ~46 MB/s = ~370 Mbit/s
```

## Common mistakes

- - False precision.
- - No peak factor.
- - Ignoring media size.
- - Numbers with no consequence.
- - Silent assumptions.

## Interview questions

**1. Estimate the storage for a photo app.**
State users, uploads per day and size; multiply, add thumbnails and replicas, project over years and say what it implies for object storage and CDN.

**2. How many servers do you need?**
Peak requests per second divided by a measured or assumed per-server capacity, plus redundancy headroom.

**3. What if your assumption is wrong?**
Show sensitivity: which conclusion changes if it is ten times higher.

**4. Why separate reads and writes?**
They scale by different techniques.

**5. How accurate must it be?**
Within an order of magnitude.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
console.log(Math.round(86_400_000 / 86400));
console.log((8 * 125) / 1000);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1000
1
```

86.4 million a day is 1,000 per second, and 125 MB per second is 1 gigabit per second.
