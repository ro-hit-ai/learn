# SQL from Python: sqlite3, SQLAlchemy and migrations

## 5-minute revision card

**Key rules**

- Never build SQL with f-strings from user input. Pass values separately: `execute("... WHERE id = ?", (user_id,))`.
- `sqlite3` is built in: one file, no server. Perfect for learning, tests and small tools.
- SQLAlchemy 2.x: classes with `Mapped[...]` fields are tables; `select(...)` builds queries; a `Session` runs them.
- `session.commit()` saves; leaving a `with Session(engine)` block without committing throws the changes away.
- Schema changes in a real database go through **migrations** (Alembic), not `create_all()`.

**3 gotchas**

- `("b")` is a string, not a tuple. One parameter needs a trailing comma: `("b",)`.
- `sqlite:///chat.db` (three slashes) is a file in the current folder; `sqlite://` is a fresh in-memory database.
- `create_all()` only creates missing tables. It never adds a column to a table that already exists.

**3 interview one-liners**

- *ORM or raw SQL?* An ORM for everyday CRUD and safety; raw SQL (still parameterised) for complex reports and tuning.
- *How do you prevent SQL injection?* Parameterised queries everywhere; never format values into SQL text.
- *Why migrations?* They are versioned, reviewable scripts that change every environment's schema the same way.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A database is a **filing cabinet with a strict clerk**. You hand the clerk a request form (SQL) with blanks, and the
values on a separate slip (the parameters). Because the values never get written onto the form itself, nobody can
sneak an extra instruction in through a "name" field.

The ORM is a **secretary who fills in the forms for you**: you say `select(Message).where(...)` and it writes the
SQL, runs it and hands back Python objects. The `Session` is the secretary's in-tray: changes pile up there until
you `commit()`.

LLM apps need this for chat history, users, usage and cost tracking, cached answers, and evaluation results.

## Coming from JavaScript

| Node | Python |
|---|---|
| `better-sqlite3` / `pg` | `sqlite3` (built in) / `psycopg` |
| Prisma, Sequelize, TypeORM | SQLAlchemy |
| Mongoose schema | a class with `Mapped[...]` fields |
| `prisma migrate` | Alembic |
| `db.query("... $1", [id])` | `execute("... ?", (id,))` (sqlite3) or `:id` with SQLAlchemy `text()` |

## Plain sqlite3

```python
import sqlite3

db = sqlite3.connect(":memory:")            # or a file: sqlite3.connect("app.db")
db.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, stars INTEGER DEFAULT 0)")
db.executemany("INSERT INTO notes (title, stars) VALUES (?, ?)", [("RAG", 3), ("Agents", 5), ("Evals", 4)])
db.commit()

for row in db.execute("SELECT title, stars FROM notes WHERE stars >= ? ORDER BY stars DESC", (4,)):
    print(row)
```

Each row comes back as a tuple. Set `db.row_factory = sqlite3.Row` to read columns by name as well.

## SQL injection in one example

```python
title = "x' OR '1'='1"
unsafe = f"SELECT count(*) FROM notes WHERE title = '{title}'"          # never do this
print(db.execute(unsafe).fetchone())                                    # (3,): every row matched
print(db.execute("SELECT count(*) FROM notes WHERE title = ?", (title,)).fetchone())   # (0,)
```

The f-string turned the input into SQL. The parameterised version treats it as a plain value. This matters for
LLM apps too: never let a model write SQL that runs with your full permissions.

## SQLAlchemy 2.x: models and a session

```python
# db.py
from datetime import datetime, timezone

from sqlalchemy import ForeignKey, String, create_engine, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    messages: Mapped[list["Message"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan", order_by="Message.id")


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("conversations.id"), index=True)
    role: Mapped[str] = mapped_column(String(20))
    content: Mapped[str]
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))

    conversation: Mapped[Conversation] = relationship(back_populates="messages")


def make_engine(url: str = "sqlite:///chat.db"):
    engine = create_engine(url)
    Base.metadata.create_all(engine)        # fine for learning; real projects use migrations
    return engine


def start_conversation(session: Session, title: str) -> int:
    convo = Conversation(title=title)
    session.add(convo)
    session.commit()
    return convo.id


def add_message(session: Session, conversation_id: int, role: str, content: str) -> None:
    if session.get(Conversation, conversation_id) is None:
        raise LookupError(f"no conversation {conversation_id}")
    session.add(Message(conversation_id=conversation_id, role=role, content=content))
    session.commit()


def history(session: Session, conversation_id: int, limit: int = 20) -> list[dict]:
    stmt = (select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.id.desc())
            .limit(limit))
    latest = session.scalars(stmt).all()
    return [{"role": m.role, "content": m.content} for m in reversed(latest)]


def message_counts(session: Session) -> list[tuple[str, int]]:
    stmt = (select(Conversation.title, func.count(Message.id))
            .outerjoin(Message)
            .group_by(Conversation.id, Conversation.title)
            .order_by(Conversation.id))
    return [(title, n) for title, n in session.execute(stmt)]


if __name__ == "__main__":
    engine = make_engine()
    with Session(engine) as session:
        cid = start_conversation(session, "First chat")
        add_message(session, cid, "user", "What is SQLite?")
        add_message(session, cid, "assistant", "A whole database in one file.")
        print(history(session, cid))
        print(message_counts(session))
```

Read it from the top:

- `Mapped[int]` is the column's Python type; `mapped_column(...)` adds database details. `content: Mapped[str]`
  alone is enough for a simple required column.
- `relationship` links the two classes, so `convo.messages` is a list of `Message` objects.
- `history` takes the **latest** `limit` messages (newest first) and then reverses them into reading order. That
  is exactly what you send to an LLM as context: the recent turns, oldest first.
- `message_counts` uses an outer join so conversations with no messages still appear, with 0.

## Worked example: test it with an in-memory database

```python
# test_db.py
import pytest
from sqlalchemy.orm import Session

from db import add_message, history, make_engine, message_counts, start_conversation


@pytest.fixture
def session():
    engine = make_engine("sqlite://")          # in memory: a brand-new database for every test
    with Session(engine) as s:
        yield s


def test_history_in_order(session):
    cid = start_conversation(session, "t")
    for i in range(3):
        add_message(session, cid, "user", f"m{i}")
    assert [m["content"] for m in history(session, cid)] == ["m0", "m1", "m2"]


def test_history_limit_keeps_latest(session):
    cid = start_conversation(session, "t")
    for i in range(5):
        add_message(session, cid, "user", f"m{i}")
    assert [m["content"] for m in history(session, cid, limit=2)] == ["m3", "m4"]


def test_unknown_conversation(session):
    with pytest.raises(LookupError):
        add_message(session, 999, "user", "hi")


def test_counts_include_empty(session):
    start_conversation(session, "empty")
    cid = start_conversation(session, "busy")
    add_message(session, cid, "user", "hi")
    assert message_counts(session) == [("empty", 0), ("busy", 1)]
```

A **fixture** (more in the pytest lesson) builds what each test needs. Every test gets its own empty in-memory
database, so tests can't affect each other and nothing is left on disk.

## Moving to PostgreSQL (optional)

The same models work on PostgreSQL; only the URL changes. Keep the URL, with its password, in your settings:

```python
# Not run in this course's checks: needs a PostgreSQL server and the psycopg package (about 4 MB).
from settings import get_settings

engine = make_engine(get_settings().database_url.get_secret_value())
# database_url looks like postgresql+psycopg://USER:PASSWORD@localhost:5432/chat
```

PostgreSQL adds things SQLite lacks: many writers at once, real users and permissions, and the `pgvector`
extension you'll meet in the RAG module. Start with SQLite; switch when you deploy.

## Migrations with Alembic (overview)

`create_all()` can't change existing tables. Alembic records each schema change as a small Python script that
runs in order on every database:

```text
pip install alembic                       (uv: uv add alembic), about 1 MB
alembic init migrations
# in migrations/env.py: target_metadata = Base.metadata, and read the URL from your settings
alembic revision --autogenerate -m "add messages table"
alembic upgrade head
```

Always read an autogenerated migration before running it: it can't tell a renamed column from a dropped one plus
a new one, and dropping loses data. (Alembic isn't run in this course's checks.)

## Common mistakes

- Formatting values into SQL with f-strings or `%`.
- Forgetting `commit()`, then wondering why the data vanished.
- Sharing one `Session` across threads or requests. Create one per request (a FastAPI dependency is ideal).
- Loading a whole table into Python to count or filter it. Let the database do it with `where`, `count`, `limit`.
- Testing against your real database file instead of a fresh in-memory one.

## Interview questions

**1. What is SQL injection and how do you prevent it?**
Input that changes the meaning of a SQL statement because it was pasted into the SQL text. Prevent it with parameterised queries (or an ORM), least-privilege database users, and validation.

**2. What does a SQLAlchemy Session do?**
It tracks the objects you load and change, groups changes into a transaction, and writes them on `commit()` (or throws them away on rollback).

**3. How would you store chat history for an LLM app?**
A conversations table and a messages table (conversation id, role, content, timestamp, token counts), indexed by conversation id; load the latest N messages in order for the prompt.

**4. Why test with an in-memory SQLite database, and what's the catch?**
It's fast and isolated. The catch: SQLite differs from PostgreSQL in places (types, concurrency, some SQL), so also run tests against PostgreSQL in CI before relying on database-specific behaviour.

**5. What does a migration tool give you over `create_all()`?**
Versioned, ordered, reviewable schema changes that can be applied (and often reversed) the same way in every environment, including changes to existing tables.

## Predict the output

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT)")
db.executemany("INSERT INTO t (name) VALUES (?)", [("a",), ("b",), ("c",)])
print(db.execute("SELECT count(*) FROM t").fetchone())
print(db.execute("SELECT id, name FROM t WHERE name = ?", ("b",)).fetchone())
print(db.execute("SELECT name FROM t WHERE id > ?", (1,)).fetchall())
db.row_factory = sqlite3.Row
row = db.execute("SELECT * FROM t WHERE id = 3").fetchone()
print(row["name"], dict(row))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
(3,)
(2, 'b')
[('b',), ('c',)]
c {'id': 3, 'name': 'c'}
```

`INTEGER PRIMARY KEY` numbers rows 1, 2, 3 automatically. `fetchone()` gives one tuple, `fetchall()` a list of
tuples (one-element tuples keep their trailing comma). After setting `row_factory`, rows can be read by column
name and turned into dicts.
