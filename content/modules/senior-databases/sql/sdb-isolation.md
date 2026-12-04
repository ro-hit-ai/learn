# Transactions and isolation levels

## 5-minute revision card

**Key rules**

- A transaction succeeds entirely or not at all.
- PostgreSQL defaults to read committed.
- Update with the condition in the statement.
- SELECT FOR UPDATE locks rows you will change.
- Serializable requires retrying.

**3 gotchas**

- Read-then-write in the application loses updates.
- After an error the transaction must be rolled back.
- Locking rows in different orders deadlocks.

**3 interview one-liners**

- *ACID?* Atomicity, consistency, isolation, durability.
- *Serialization failure code?* 40001.
- *Avoid deadlocks?* Lock in a consistent order.

---

**Track:** Senior · **Level:** CORE. PGlite has a single connection, so the **two-session examples were not run**. Single-session behaviour is tested.

## Mental model

**Editing a shared document**: do others see your half-typed sentence, and what if you both change the same line?

## Levels in PostgreSQL

| level | prevents |
|---|---|
| read committed | dirty reads |
| repeatable read | also non-repeatable and phantom reads |
| serializable | also serialization anomalies |

## Lost update (two sessions, not run here)

```text
T1: read balance 100          T2: read balance 100
T1: write 100-30 = 70         T2: write 100-50 = 50   <- T1 lost
fix: UPDATE ... SET balance = balance - 30 WHERE balance >= 30
 or  SELECT ... FOR UPDATE
```

## Rollback

```sql
CREATE TABLE acc (id int PRIMARY KEY, bal int CHECK (bal >= 0));
INSERT INTO acc VALUES (1, 10);
BEGIN;
UPDATE acc SET bal = bal + 5 WHERE id = 1;
ROLLBACK;
SELECT bal FROM acc;
-- output:
--   10
```

## Common mistakes

- - Check then act without protection.
- - Transactions held open during network calls.
- - Ignoring serialization failures.
- - Assuming the default is serializable.
- - Autocommit for multi-step changes.

## Interview questions

**1. What does ACID mean?**
All-or-nothing changes, valid states, isolation between concurrent work and durability once committed.

**2. Which anomalies exist?**
Dirty, non-repeatable and phantom reads, lost updates and write skew.

**3. Optimistic versus pessimistic locking?**
Detect conflict at write using a version, or lock before reading.

**4. How handle deadlocks?**
Consistent lock order, short transactions and retry.

**5. When use serializable?**
When invariants span rows and correctness matters more than occasional retries.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let balance = 100;
async function withdraw(n) { const seen = balance; await null; if (seen >= n) balance = seen - n; }
Promise.all([withdraw(30), withdraw(50)]).then(() => console.log(balance));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
50
```

Both read 100; the later write replaces the earlier one: a lost update.
