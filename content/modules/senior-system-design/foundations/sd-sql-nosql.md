# SQL vs NoSQL and indexing

## 5-minute revision card

**Key rules**

- Choose from the queries and guarantees you need.
- An index speeds reads and slows writes.
- Compound order: equality, sort, range.
- Check the query plan.
- Denormalise on purpose, with an update path.

**3 gotchas**

- An index that starts with a field the query does not filter on.
- Indexing a field with very few values and expecting much.
- Duplicated data that is never updated.

**3 interview one-liners**

- *Why B-trees?* Ordered, shallow search that supports ranges and sorting.
- *Covering index?* The index alone answers the query.
- *NoSQL families?* Document, key-value, wide-column and graph.

---

**Track:** Senior · **Level:** CORE.

## Mental model

An index is the **index at the back of a book**: sorted entries pointing to pages. It saves reading every page, takes space, and must be updated whenever the book changes.

## Families

| Store | Shape | Strong at |
|---|---|---|
| relational | tables | joins, constraints, transactions |
| document | nested records | reading an aggregate in one go |
| key-value | key to blob | very fast lookups |
| wide-column | partitioned rows | huge write volume by known key |
| graph | nodes and edges | deep relationships |

Many relational databases handle JSON, and many document stores have transactions. Decide by access patterns, not labels.

## B-tree

```text
              [ m ]
          /           \
     [ d , h ]      [ r , w ]
     /   |   \      /   |   \
   leaves in sorted order, linked for range scans
```

```js
function steps(n, fanout) { let d = 0; for (let s = 1; s < n; s *= fanout) d++; return d; }
console.log(steps(1_000_000, 100));   // -> 3
```

About three levels reach a million entries.

## Compound order

For `find({ userId, createdAt: { $gt: t } }).sort({ priority: 1 })` use `{ userId, priority, createdAt }`: equality, then sort, then range.

## Costs

Each index is extra writes and memory. Remove the ones no query uses.

## Common mistakes

- - Choosing NoSQL "for scale" without a scaling need.
- - One index per field instead of per query.
- - Large offsets for deep pages.
- - No constraints, hoping the app is perfect.
- - Never reading the plan.

## Interview questions

**1. When would you choose relational?**
Related data with integrity rules, ad hoc queries and multi-row transactions.

**2. When a document store?**
Data read and written as an aggregate, with flexible shape and a clear partition key.

**3. Why not index everything?**
Writes slow down, memory fills and the planner has more to consider.

**4. What does EXPLAIN tell you?**
Whether an index was used, how much was examined compared with returned, and whether sorting happened in memory.

**5. What is denormalisation's price?**
Faster reads in exchange for duplicated data that needs reliable updates.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const rows = [5, 1, 9, 3, 7];
const index = [...rows].sort((a, b) => a - b);
console.log(index.filter((v) => v >= 3 && v <= 7).join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3,5,7
```

A sorted structure makes a range a single contiguous slice.
