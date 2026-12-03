# MongoDB documents, CRUD and queries

**MongoDB** stores data as JSON-like **documents** grouped into **collections**.

## Mental model

A collection is a **folder of forms**. Each form (document) can have its own fields and nested sections. Queries describe **what a matching form looks like**.

## Basics

| SQL word | MongoDB word |
|---|---|
| table | collection |
| row | document |
| column | field |
| primary key | `_id` |

## CRUD in mongosh

```js
use shop
db.products.insertOne({ name: 'Chai', price: 40, tags: ['hot'] })
db.products.find({ price: { $lt: 50 } })
db.products.findOne({ name: 'Chai' })
db.products.updateOne({ name: 'Chai' }, { $set: { price: 45 } })
db.products.deleteOne({ name: 'Chai' })
```

## Query operators

`$eq $ne $gt $gte $lt $lte $in $nin $and $or $exists $regex`

Dot notation reaches nested fields: `{ 'address.city': 'Pune' }`. An array field matches if **any** element matches.

## Update operators

`$set`, `$unset`, `$inc`, `$push`, `$pull`, `$addToSet`. Without an operator, `replaceOne` overwrites the whole document.

## Shaping results

```js
db.products.find({}, { name: 1, _id: 0 }).sort({ price: -1 }).skip(10).limit(5)
```

## Safety

`deleteMany({})` removes everything. Check your filter with `find` first. Never put raw user objects into a filter: `{ password: { $ne: null } }` is an **injection**.

## Common mistakes

- Empty filters in update or delete.
- Forgetting `$set`.
- Comparing `_id` with a plain string in mongosh (use `ObjectId('...')`).
- Passing request bodies directly into queries.
- Unlimited result sets.

## Interview questions

**1. Document versus relational databases?**
Documents store nested flexible records; relational databases use tables with fixed schemas and joins.

**2. What is _id?**
The unique primary key of every document.

**3. What does $set do?**
Changes only the named fields.

**4. How do you paginate?**
With sort plus skip and limit, or range queries on an indexed field for large data.

**5. What is NoSQL injection?**
User input that is interpreted as query operators.

## Key points

- Collections of documents.
- Filters describe matches.
- Update with operators.
- Validate input before querying.
