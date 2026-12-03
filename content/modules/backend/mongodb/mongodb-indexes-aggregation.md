# Indexes, aggregation and SQL vs NoSQL

Indexes make queries fast; aggregation answers questions like "total sales per category".

## Mental model

An index is the **index at the back of a book**: jump to the page instead of reading everything. An aggregation pipeline is a **factory line**: documents pass through stations that filter, group and reshape them.

## Indexes

```js
db.users.createIndex({ email: 1 }, { unique: true })
db.notes.createIndex({ userId: 1, createdAt: -1 })
db.notes.find({ userId }).sort({ createdAt: -1 }).explain('executionStats')
```

`COLLSCAN` means every document was read; `IXSCAN` used an index. Indexes cost space and slow writes, so index what you query.

## Aggregation

```js
db.orders.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$customer', total: { $sum: '$total' }, count: { $sum: 1 } } },
  { $sort: { total: -1 } },
  { $limit: 3 },
])
```

Put `$match` first so indexes help and later stages handle less. `$lookup` joins collections, `$unwind` expands arrays.

## SQL vs NoSQL (STRETCH)

| | SQL (PostgreSQL) | Document (MongoDB) |
|---|---|---|
| Shape | tables, fixed schema | flexible documents |
| Relations | joins, foreign keys | embed or reference |
| Strength | consistency, complex queries | nested data, quick iteration |

```sql
SELECT customer, SUM(total) FROM orders WHERE status = 'paid' GROUP BY customer;
```

An **ORM** (Prisma, Sequelize) maps tables to objects; an **ODM** (Mongoose) does the same for documents. Both support transactions.

## Common mistakes

- No index on fields you filter and sort often.
- Indexing everything.
- `$match` late in a pipeline.
- Forgetting the `$` in `'$total'`.
- Saying NoSQL has no schema: your code still assumes one.

## Interview questions

**1. What is an index?**
A data structure that lets the database find documents without scanning everything.

**2. What is the cost of indexes?**
Extra storage and slower writes.

**3. What is an aggregation pipeline?**
A sequence of stages that transform documents to compute results.

**4. When choose SQL over MongoDB?**
With strongly related data, complex joins and strict consistency requirements.

**5. ORM vs ODM?**
Object-relational mapper for SQL; object-document mapper for document databases.

## Key points

- Index what you query.
- Check with explain.
- $match early, then $group.
- Choose the database by the shape of data.
