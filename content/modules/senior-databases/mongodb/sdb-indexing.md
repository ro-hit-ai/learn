# Indexing and explain plans

## 5-minute revision card

**Key rules**

- Index for real queries.
- Equality, then sort, then range is a good starting order.
- Compare keys and documents examined with results returned.
- Avoid in-memory sorts on large sets.
- Remove unused indexes.

**3 gotchas**

- A compound index helps only from its leading field.
- Each index slows writes and uses memory.
- A low-selectivity index may barely help.

**3 interview one-liners**

- *COLLSCAN?* Every document was examined.
- *Covered query?* Answered from the index alone.
- *Prefix rule?* An index on a,b,c serves a and a,b.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **phone book sorted by surname, then first name**: great for "Rao", great for "Rao, Asha", useless for "everyone called Asha".

## ESR

```text
index { userId: 1, createdAt: -1, total: 1 }
         equality     sort          range
```

## Reading a plan

```text
IXSCAN -> FETCH            good
COLLSCAN                   no usable index
SORT                       sorting in memory
keysExamined ~ nReturned   efficient
```

## See it

```js
import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27018/?directConnection=true');
const db = client.db('lab_demo_index');
await db.dropDatabase();
const c = db.collection('t');
await c.insertMany(Array.from({ length: 100 }, (_, i) => ({ n: i % 10 })));
const before = await c.find({ n: 3 }).explain('executionStats');
await c.createIndex({ n: 1 });
const after = await c.find({ n: 3 }).explain('executionStats');
console.log(before.executionStats.totalDocsExamined, after.executionStats.totalDocsExamined, after.executionStats.nReturned);   // -> 100 10 10
await db.dropDatabase();
await client.close();
```

## Special indexes

Unique, partial, TTL, multikey (arrays), text and geospatial.

## Common mistakes

- - One index per field and hoping.
- - Wrong field order.
- - Ignoring the sort.
- - Never checking explain.
- - Building large indexes carelessly in production.

## Interview questions

**1. How diagnose a slow query?**
Run explain with execution statistics and compare examined to returned, and look for collection scans and sorts.

**2. What is the ESR guideline?**
Order compound index fields as equality, sort and range.

**3. What is a covered query?**
One whose filter and projection are satisfied by the index.

**4. Why not index everything?**
Writes, storage and memory costs grow.

**5. What is a multikey index?**
An index on an array field with an entry per element.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const index = ['userId', 'status', 'createdAt'];
const usable = (fields) => { let n = 0; while (fields.includes(index[n])) n++; return n; };
console.log(usable(['status']), usable(['userId', 'createdAt']), usable(['status', 'userId']));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 1 2
```

Only an unbroken prefix of the index narrows the search; the order of conditions in the query does not matter.
