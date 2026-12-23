# Text-to-SQL, safely

## 5-minute revision card

**Key rules**

- The model writes the query, and the **database** decides what's allowed. Never check SQL by looking for forbidden words.
- Four walls: a read-only login, only the tables it needs, a time limit, a row limit.
- The most dangerous query isn't `DROP TABLE`. It's a correct query that answers **another question**.
- Show people how the number was made: the filter, the period and the SQL.
- Test by comparing **results**, not SQL texts.

**3 gotchas**

- "Revenue" means three things in your company. The model picks one, silently.
- A join that doubles rows, and a sum that's then twice as high. No error.
- An error message with table names and values goes straight to the user.

**3 interview one-liners**

- *How do you make it safe?* Rights in the database: read-only, few views, limits. Checks in code are the second wall.
- *How do you make it right?* Clear views with good names, defined terms, examples, and a test set of real questions.
- *When not?* If people ask the same ten questions. Then write ten good queries, and let the model choose one.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

An **intern on the first day with a key to the archive**. They're quick and write good notes. You don't tell them "please don't burn anything". You give them a key that opens only the reading room, copies and not originals, and one hour. And when they come back with "revenue was 40,000", you ask: "Which months? With or without tax?"

## Why checking the text doesn't work

`if "delete" in sql.lower()` blocks a harmless `SELECT deleted_at`, and lets other things through: another command, a function that writes, a comment in the middle of a word. Databases have a system for rights, and it has been tested for decades. Use it.

- **Postgres:** a separate login with `GRANT SELECT` on a few views, `default_transaction_read_only = on` and a `statement_timeout`.
- **SQLite:** open the file with `mode=ro`, plus an *authorizer*, a function that SQLite asks for each action.

## Worked example: four walls in SQLite

```python
# safe_sql.py: the database asks our function before it does anything.
import sqlite3


def make_db():
    db = sqlite3.connect(":memory:")
    db.executescript("""
        CREATE TABLE hires (id INTEGER, bike TEXT, day TEXT, euros REAL, cancelled INTEGER);
        CREATE TABLE staff (name TEXT, salary REAL);
        INSERT INTO hires VALUES (1,'city','2026-11-02',12,0), (2,'cargo','2026-11-03',40,0),
                                 (3,'city','2026-11-03',12,1), (4,'electric','2026-12-01',27,0);
        INSERT INTO staff VALUES ('Ana', 3100);
    """)
    return db


def safe_query(db, sql, allowed, max_rows=100, max_steps=200_000):
    denied = []

    def ask_first(action, arg1, arg2, *_):
        if action in (sqlite3.SQLITE_SELECT, sqlite3.SQLITE_FUNCTION, sqlite3.SQLITE_RECURSIVE):
            return sqlite3.SQLITE_OK
        if action == sqlite3.SQLITE_READ and arg1 in allowed:
            return sqlite3.SQLITE_OK
        denied.append(arg1)
        return sqlite3.SQLITE_DENY

    db.set_authorizer(ask_first)
    db.set_progress_handler(lambda: 1, max_steps)          # called after max_steps small steps: stop
    try:
        rows = db.execute(sql).fetchmany(max_rows + 1)     # one more than we show, to know if there's more
    except sqlite3.DatabaseError as err:
        if denied:
            raise PermissionError("This question needs data that isn't available here.") from err
        raise
    finally:
        db.set_authorizer(None)
        db.set_progress_handler(None, 0)
    return {"rows": rows[:max_rows], "cut": len(rows) > max_rows}


db = make_db()
print(safe_query(db, "SELECT bike, SUM(euros) FROM hires WHERE cancelled = 0 GROUP BY bike ORDER BY bike", {"hires"}))
for bad in ("DELETE FROM hires", "SELECT name, salary FROM staff",
            "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT MAX(x) FROM n"):
    try:
        safe_query(db, bad, {"hires"})
    except (PermissionError, sqlite3.DatabaseError) as err:
        print(type(err).__name__, "|", err)
```

```text
{'rows': [('cargo', 40.0), ('city', 12.0), ('electric', 27.0)], 'cut': False}
PermissionError | This question needs data that isn't available here.
PermissionError | This question needs data that isn't available here.
OperationalError | interrupted
```

- **The list says what's allowed.** Everything else is forbidden, also things you've never thought of.
- **`max_rows + 1`** is a cheap way to know that there's more. Say so to the user: "the first 100".
- **The user sees a friendly sentence.** The real error goes to your log. A syntax error may go back to the **model**, which can often repair its query. Allow two tries.
- **Python's `execute` takes one statement only**, so `SELECT 1; DROP TABLE hires` fails before anything runs.

## The harder half: is it the right number?

"What did we earn in November?" All three queries run without an error:

| Query | Result |
|---|---|
| all hires in November | 64 |
| without the cancelled one | 52 |
| only hires that are paid by today | the table doesn't know |

What helps, in this order:

1. **Views with clear names.** A view `paid_hires` without cancelled ones, and no access to the raw table. The model can't forget a filter that's already there.
2. **A list of terms** in the prompt: "Revenue = sum of `euros` in `paid_hires`, by the day of the hire."
3. **Real examples**: five questions with their right query. Choose the ones most like the new question.
4. **Say it back.** "Revenue from paid hires, 1 to 30 November, without cancelled ones: 52 euros." A person sees at once if that's not what they meant.
5. **Ask when it's unclear.** "This year" in January: which one?

## Testing: compare results

Two very different queries can both be right. So run the model's query and yours on a small test database, and compare the rows. The order counts only if the question asks for one. Put traps in the test data: a cancelled hire, an empty value, a customer with two addresses, a date on the last day of the month. On clean data, wrong queries look right.

## Common mistakes

- The app's normal database login, with all its rights.
- 200 tables in the prompt. Choose the few that fit first, or offer views.
- Running heavy questions on the database that also serves the shop. Use a copy for reading.
- Showing a number without its period and filter.

## Interview questions

**1. How do you stop a model from deleting data?**
With a login that can't delete. The prompt and code checks are extras. If all of them fail, the database still says no.

**2. The query is allowed, but takes ten minutes. What now?**
A time limit in the database, a limit for rows, and a copy for reading, so that nobody else has to wait.

**3. How do you measure quality?**
A set of real questions with my own queries, run on a test database with traps, and a comparison of the rows. Then I sort the errors: wrong table, wrong filter, wrong join, unclear question.

**4. What if different users may see different rows?**
Row-level rights in the database, or views that filter by the logged-in user. The user's id comes from the session and never from the model.

**5. When would you not use text-to-SQL?**
For a few fixed questions, or when a wrong number is expensive and nobody checks it. Then I offer tested queries with parameters as tools.

## Predict the output

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE orders (id INTEGER, euros INTEGER);
CREATE TABLE notes (order_id INTEGER, text TEXT);
INSERT INTO orders VALUES (1, 10), (2, 20);
INSERT INTO notes VALUES (1, 'call back'), (1, 'paid cash');
""")
print(db.execute("SELECT SUM(euros) FROM orders").fetchone()[0])
print(db.execute("SELECT SUM(euros) FROM orders JOIN notes ON order_id = id").fetchone()[0])
print(db.execute("SELECT SUM(euros) FROM orders LEFT JOIN notes ON order_id = id").fetchone()[0])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
30
20
40
```

Order 1 has two notes, so a join counts it twice. The plain join also loses order 2, which has no note. Three allowed queries, three numbers, and only the first is right.
