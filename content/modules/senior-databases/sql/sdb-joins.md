# SQL joins

## 5-minute revision card

**Key rules**

- Inner join keeps matches only.
- Left join keeps every left row.
- Conditions on the right table belong in ON for outer joins.
- NULL is never equal to NULL.
- Check row counts after joining.

**3 gotchas**

- A WHERE on the right table turns a left join into an inner join.
- Joining two one-to-many tables multiplies rows.
- count(*) counts the null row of a left join.

**3 interview one-liners**

- *Anti-join?* Left join where the right key is null, or NOT EXISTS.
- *count(col)?* Counts non-null values only.
- *Top per group?* Window functions or DISTINCT ON.

---

**Track:** Senior · **Level:** CORE. SQL here is run with PGlite, which is PostgreSQL compiled to WebAssembly. Nothing was run on a PostgreSQL server.

## Mental model

**Matching two guest lists**: only people on both (inner), everyone on mine with blanks where yours is silent (left).

## Kinds

```text
inner   A ∩ B
left    all A, B or NULL
right   all B, A or NULL
full    everything, NULLs where unmatched
cross   every pair
```

## Data

```sql
CREATE TABLE customers (id int PRIMARY KEY, name text);
CREATE TABLE orders (id int PRIMARY KEY, customer_id int REFERENCES customers, total int);
INSERT INTO customers VALUES (1,'Asha'), (2,'Ben');
INSERT INTO orders VALUES (10,1,5), (11,1,7);
```

## Left join with counts

```sql
SELECT c.name, count(o.id) AS orders, count(*) AS rows, coalesce(sum(o.total), 0) AS total
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name ORDER BY c.name;
-- output:
--   Asha | 2 | 2 | 12
--   Ben | 0 | 1 | 0
```

## ON versus WHERE

```sql
SELECT c.name, o.id FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.total > 6;
-- output:
--   Asha | 11
```

Ben vanished because `NULL > 6` is not true.

## Common mistakes

- - Filtering outer joins in WHERE.
- - Forgetting the join condition.
- - Summing after row multiplication.
- - Using = NULL.
- - SELECT * across joins.

## Interview questions

**1. Inner versus left join?**
Inner returns matched pairs; left returns all left rows with nulls where unmatched.

**2. How find customers without orders?**
NOT EXISTS, or a left join with the right key IS NULL.

**3. WHERE versus HAVING?**
WHERE filters rows before grouping; HAVING filters groups.

**4. Why NOT IN can surprise?**
A null in the list makes the condition unknown for every row.

**5. Top three per group?**
row_number over a partition and filter on it.

## Predict the output

Write your answer down **before** scrolling to the end.

```sql
SELECT count(*) AS rows, count(x) AS non_null FROM (VALUES (1), (NULL), (3)) AS t(x);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 | 2
```

`count(*)` counts rows while `count(x)` skips nulls.
