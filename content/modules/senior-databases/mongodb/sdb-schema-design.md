# Schema design patterns

## 5-minute revision card

**Key rules**

- Model for how the data is read and written.
- Data used together is stored together.
- Never let an array grow without bound.
- A single document update is atomic.
- Duplicate on purpose, with a plan to update.

**3 gotchas**

- Documents have a 16 MB limit.
- Embedded copies go stale unless something updates them.
- Deep pagination inside one array is awkward.

**3 interview one-liners**

- *Embed when?* Bounded child data read with its parent.
- *Reference when?* Unbounded, shared or independently queried data.
- *Subset pattern?* Keep the few most used items embedded, the rest elsewhere.

---

**Track:** Senior · **Level:** CORE. The samples run against a real MongoDB. The lab uses MERN Sprint's own database server with a separate database name.

## Mental model

Packing for a trip: **what you need together goes in one bag**; the whole library stays home and you carry a list.

## Decide

```text
how many children?  few and bounded -> embed
                    unbounded        -> own collection
read together?      yes -> embed or subset
shared by many?     yes -> reference
```

## Patterns

| pattern | idea |
|---|---|
| subset | embed the latest N |
| computed | store counts and totals |
| extended reference | copy a few fields of the referenced document |
| bucket | group many small events per document |
| schema version | a field saying which shape this is |

## Atomic subset update

```js
import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27018/?directConnection=true');
const db = client.db('lab_demo_schema');
await db.dropDatabase();
const posts = db.collection('posts');
await posts.insertOne({ _id: 1, count: 0, latest: [] });
for (const text of ['a', 'b', 'c']) {
  await posts.updateOne({ _id: 1 }, { $inc: { count: 1 }, $push: { latest: { $each: [text], $slice: -2 } } });
}
const p = await posts.findOne({ _id: 1 });
console.log(p.count, p.latest.join());   // -> 3 b,c
await db.dropDatabase();
await client.close();
```

## Common mistakes

- - Copying relational design table by table.
- - Unbounded embedded arrays.
- - Read-modify-write in application code for counters.
- - No plan for duplicated fields.
- - Designing before listing queries.

## Interview questions

**1. Embed or reference?**
Decide from access patterns, cardinality, growth and sharing.

**2. What is the subset pattern?**
Embedding only the most frequently read portion of a large set.

**3. How keep a counter correct?**
Update it in the same atomic operation using $inc.

**4. How migrate shapes?**
Version documents and migrate lazily or in batches while code reads both.

**5. Is duplication bad?**
It is a trade of write complexity for read speed that must be managed.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const post = { latest: ['a', 'b', 'c'] };
const slice = (arr, n) => (n < 0 ? arr.slice(n) : arr.slice(0, n));
console.log(slice([...post.latest, 'd'], -3).join(), slice(post.latest, 1).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
b,c,d a
```

A negative `$slice` keeps the last items; a positive one keeps the first.
