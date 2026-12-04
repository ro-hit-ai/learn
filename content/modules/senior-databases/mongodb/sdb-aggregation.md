# Aggregation pipeline in depth

## 5-minute revision card

**Key rules**

- Filter early so indexes can help.
- Each stage receives the previous output.
- Unwind before grouping array items.
- Join late, after reducing the set.
- Name output fields clearly.

**3 gotchas**

- $unwind drops documents with empty arrays unless told to preserve them.
- $group output order is not guaranteed.
- A match after grouping cannot use the original index.

**3 interview one-liners**

- *$match first?* It can use indexes and shrinks the work.
- *$facet?* Several pipelines over the same input.
- *$lookup?* A left outer join into another collection.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **factory line**: each station transforms what arrives and passes it on. Reject faulty parts at the first station.

## Typical line

```text
$match -> $unwind -> $group -> $sort -> $limit -> $lookup -> $project
```

## Group and sort

```js
import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27018/?directConnection=true');
const db = client.db('lab_demo_agg');
await db.dropDatabase();
await db.collection('s').insertMany([{ c: 'a', n: 2 }, { c: 'b', n: 5 }, { c: 'a', n: 4 }]);
const out = await db.collection('s').aggregate([{ $group: { _id: '$c', total: { $sum: '$n' } } }, { $sort: { total: -1 } }]).toArray();
console.log(out.map((o) => `${o._id}:${o.total}`).join());   // -> a:6,b:5
await db.dropDatabase();
await client.close();
```

## Unwind

```text
{ items: [x, y] }  ->  { items: x }, { items: y }
{ items: [] }      ->  (nothing)
```

## Windows and facets

`$setWindowFields` computes running totals and ranks; `$facet` returns, for example, a page and a count together.

## Common mistakes

- - Loading everything and reducing in JavaScript.
- - Late filtering.
- - Unindexed lookup field.
- - Huge $group without disk considerations.
- - Relying on natural order.

## Interview questions

**1. How optimise a pipeline?**
Match and sort early on indexed fields, project only what is needed and lookup after reducing.

**2. Difference between find and aggregate?**
Aggregate can transform, group and join through stages.

**3. How paginate with a total?**
Use $facet or separate queries.

**4. What limits exist?**
Memory limits per stage with spilling to disk, and result document size limits.

**5. When precompute instead?**
When the same heavy aggregation runs often; maintain a summary collection.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const docs = [{ tags: ['a', 'b'] }, { tags: [] }, {}];
const unwound = docs.flatMap((d) => (d.tags ?? []).map((t) => t));
console.log(docs.length, unwound.length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 2
```

Like `$unwind`, documents with an empty or missing array produce nothing.
