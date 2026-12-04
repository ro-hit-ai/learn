# SQL indexes

## 5-minute revision card

**Key rules**

- Index columns used to filter, join and sort.
- Column order matters in composite indexes.
- A function on a column needs a matching expression index.
- Partial indexes cover the interesting rows only.
- Measure before and after.

**3 gotchas**

- Foreign keys are not indexed automatically in PostgreSQL.
- A leading wildcard LIKE cannot use a plain B-tree.
- On tiny tables a sequential scan is correct.

**3 interview one-liners**

- *Default type?* B-tree.
- *Index-only scan?* Answered from the index, given visibility information.
- *Build without blocking writes?* CREATE INDEX CONCURRENTLY.

---

**Track:** Senior · **Level:** CORE.

## Mental model

The **index at the back of a book**: sorted, points to pages, and costs paper to keep.

## B-tree

```text
          [ m ]
        /       \
   [ d  h ]    [ r  w ]
     leaves hold keys in order -> row locations
```

## Watch the planner

```sql
CREATE TABLE u (id int, email text);
INSERT INTO u SELECT g, 'User' || g || '@x' FROM generate_series(1, 5000) g;
CREATE INDEX u_lower ON u (lower(email));
ANALYZE u;
EXPLAIN (COSTS OFF) SELECT * FROM u WHERE lower(email) = 'user7@x';
```

Look for an index scan using `u_lower`. Filtering on `email` alone would not use it.

## Cost of writes

Every insert, and many updates, must maintain each index.

## Common mistakes

- - Indexing every column.
- - Wrong order in composite indexes.
- - Expecting use on low selectivity.
- - Forgetting ANALYZE after bulk loads in tests.
- - Duplicate indexes.

## Interview questions

**1. How does a B-tree index help?**
It locates keys and ranges in logarithmic steps and returns them in order.

**2. Composite index order?**
Put equality columns first, then range or sort columns.

**3. What is a partial index?**
An index over rows matching a condition, smaller and cheaper.

**4. Why might an index be ignored?**
Low selectivity, small table, mismatched expression or type, or stale statistics.

**5. What is a covering index?**
One containing all columns a query needs, possibly through INCLUDE.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const rows = 1000000;
const steps = Math.ceil(Math.log2(rows));
console.log(steps, steps < rows / 1000);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
20 true
```

A balanced search needs about twenty comparisons for a million keys.
