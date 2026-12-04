# Reading query plans

## 5-minute revision card

**Key rules**

- Read the tree from the most indented nodes.
- ANALYZE actually runs the query.
- Large gaps between estimated and actual rows point to statistics.
- Keep indexed columns bare in conditions.
- Fix the biggest cost first.

**3 gotchas**

- EXPLAIN ANALYZE on an UPDATE or DELETE really changes data.
- Actual time per node is per loop.
- Plans differ with data volume.

**3 interview one-liners**

- *Seq scan?* Reads the whole table.
- *Nested loop good when?* The outer side is small and the inner is indexed.
- *Sargable?* A condition an index can search.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **route printout** from the navigator: which roads, in what order, with estimated times you can compare with the real drive.

## Nodes

```text
Seq Scan / Index Scan / Bitmap Heap Scan
Nested Loop / Hash Join / Merge Join
Sort / Aggregate / Limit
```

## A plan

```sql
CREATE TABLE e (id int, at int);
INSERT INTO e SELECT g, g FROM generate_series(1, 5000) g;
CREATE INDEX e_at ON e (at);
ANALYZE e;
EXPLAIN SELECT * FROM e WHERE at + 0 = 10;
EXPLAIN SELECT * FROM e WHERE at = 10;
```

The first hides the column inside an expression and scans everything.

## Safe analysis of writes

```text
BEGIN; EXPLAIN ANALYZE DELETE ...; ROLLBACK;
```

## Common mistakes

- - Judging by cost numbers alone.
- - Testing on ten rows.
- - Functions around indexed columns.
- - OFFSET for deep pages.
- - Ignoring row estimate errors.

## Interview questions

**1. How investigate a slow query?**
EXPLAIN ANALYZE with buffers, find the expensive node and estimate errors, then index or rewrite.

**2. Hash join versus nested loop?**
Hash join suits larger unsorted inputs; nested loop suits few outer rows with an indexed inner.

**3. What is cost?**
The planner's arbitrary units for comparing plans.

**4. Why are estimates wrong?**
Stale or insufficient statistics and correlated columns.

**5. What does sargable mean?**
Written so an index can narrow the search.

## Predict the output

Write your answer down **before** scrolling to the end.

```sql
CREATE TABLE p (n int);
INSERT INTO p VALUES (1), (2);
BEGIN;
DELETE FROM p;
ROLLBACK;
SELECT count(*) AS n FROM p;
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2
```

Rolling back restores the rows, which is how writes can be analysed safely.
