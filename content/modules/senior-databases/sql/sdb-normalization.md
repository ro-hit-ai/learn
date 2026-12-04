# Normalization

## 5-minute revision card

**Key rules**

- One fact in one place.
- Every row has a key.
- Columns depend on the whole key and nothing else.
- Let constraints guard the data.
- Denormalise only for a measured reason.

**3 gotchas**

- Comma-separated values in a column break querying.
- A price copied onto an order line is history, not duplication.
- Missing foreign keys allow orphans.

**3 interview one-liners**

- *1NF?* Atomic values, no repeating groups.
- *2NF?* No dependency on part of a composite key.
- *3NF?* No dependency of non-key columns on other non-key columns.

---

**Track:** Senior · **Level:** CORE.

## Mental model

An **address book**: if a friend moves, you should have to correct one line, not forty.

## Anomalies

```text
flat: order | customer | customer_email | product | price
update: email repeated on many rows
insert: cannot add a customer without an order
delete: removing the last order loses the customer
```

## Constraints

```sql
CREATE TABLE users (id int PRIMARY KEY, email text NOT NULL UNIQUE);
CREATE TABLE posts (id int PRIMARY KEY, author int NOT NULL REFERENCES users ON DELETE CASCADE, rating int CHECK (rating BETWEEN 1 AND 5));
INSERT INTO users VALUES (1, 'a@x');
INSERT INTO posts VALUES (1, 1, 5);
DELETE FROM users;
SELECT count(*) AS posts FROM posts;
-- output:
--   0
```

## Many to many

```text
students 1--* enrolments *--1 courses
```

## Common mistakes

- - Repeating groups such as phone1, phone2.
- - Natural keys that change.
- - Integrity checked only in code.
- - Over-splitting trivial data.
- - Floats for money.

## Interview questions

**1. Why normalise?**
To remove redundancy and the update, insert and delete anomalies it causes.

**2. Explain third normal form.**
Non-key columns depend on the key, the whole key and nothing but the key.

**3. When denormalise?**
When measured read performance needs it and updates can keep copies correct.

**4. How model many to many?**
A junction table with foreign keys and a composite uniqueness rule.

**5. Why constraints in the database?**
They hold for every writer, including bugs and scripts.

## Predict the output

Write your answer down **before** scrolling to the end.

```sql
CREATE TABLE t (a int, b int, UNIQUE (a, b));
INSERT INTO t VALUES (1, NULL), (1, NULL);
SELECT count(*) AS n FROM t;
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2
```

By default nulls are distinct from each other, so the unique constraint does not block these rows.
