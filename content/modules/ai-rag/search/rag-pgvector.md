# Postgres and pgvector

## 5-minute revision card

**Key rules**

- pgvector adds a `vector(n)` column type to Postgres, plus `halfvec` (16-bit, half the size), `sparsevec` and
  `bit`. Enable it once per database with `CREATE EXTENSION vector;`.
- Operators: `<->` L2 distance, `<#>` **negative** inner product, `<=>` **cosine distance**, `<+>` L1. Order by
  the distance ascending: `ORDER BY embedding <=> $1 LIMIT 5`. Cosine similarity is `1 - (a <=> b)`.
- An index only helps if its **operator class matches the operator**: `vector_cosine_ops` for `<=>`,
  `vector_l2_ops` for `<->`, `vector_ip_ops` for `<#>`.
- **HNSW** (`USING hnsw`, defaults `m = 16`, `ef_construction = 64`; query knob `hnsw.ef_search`, default 40) is
  the usual choice. HNSW indexes take up to 2,000 dimensions for `vector` and 4,000 for `halfvec`.
- Filters are ordinary `WHERE` clauses. Since pgvector 1.0, **iterative index scans** are on by default for
  HNSW, so filtered queries keep scanning until enough rows match.

**3 gotchas**

- Indexing with `vector_l2_ops` and querying with `<=>`: the index is silently ignored and Postgres scans the whole table.
- Building SQL with f-strings from request data. Column names come from an allow-list; values are always parameters.
- Expecting `ORDER BY ... LIMIT` with an approximate index to be exact. It's approximate, like any HNSW.

**3 interview one-liners**

- *Why pgvector over a dedicated vector database?* One database: joins, transactions, backups, permissions and filters you already run.
- *Which operator is cosine?* `<=>`, cosine distance; similarity is 1 minus it.
- *How do filters interact with HNSW?* The index returns candidates in distance order; iterative scans keep going until enough rows pass the filter.

---

**Track:** AI Engineer · **Embeddings, vector search and RAG**.

## Mental model

pgvector turns Postgres into a database where **"how similar is this row to my question?" is just another
column you can sort by**. Everything else stays normal SQL: `WHERE access = 'public'`, joins to a users table,
transactions when you replace a document's chunks, and the backups you already have. The HNSW index is to
`ORDER BY embedding <=> $1` what a B-tree index is to `ORDER BY created_at`.

## Running it

The official image bundles Postgres and pgvector (about a 175 MB download, more once unpacked). The lesson
on Docker earlier today covers the basics. Bind the port to `127.0.0.1` so only your machine can connect, and
take the password from an environment variable, never from code:

```bash
# Not run in this course's checks: Docker and Postgres aren't installed on the machine that checked it.
export PGPASSWORD=choose-a-local-password          # this terminal only
docker run --name rag-pg -e POSTGRES_PASSWORD="$PGPASSWORD" -p 127.0.0.1:5432:5432 -d pgvector/pgvector:pg19-trixie
```

`pg19-trixie` means "the newest pgvector, on Postgres 19, on Debian trixie"; tags such as `1.0.0-pg19` pin the
pgvector version too. Python's psycopg reads `PGPASSWORD` from the environment automatically, so the
connection string `postgresql://postgres@localhost:5432/postgres` contains no secret.

## The SQL you need

```sql
-- Not run in this course's checks. Syntax from the pgvector 1.0 README, December 2026.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE chunks (
    id text PRIMARY KEY,
    doc_id text NOT NULL,
    access text NOT NULL,
    text text NOT NULL,
    embedding vector(256) NOT NULL
);

-- Nearest 5 public chunks by cosine distance, with the similarity as a column
SELECT id, 1 - (embedding <=> '[0.1, 0.2, ...]') AS score
FROM chunks
WHERE access = 'public'
ORDER BY embedding <=> '[0.1, 0.2, ...]'
LIMIT 5;

-- Approximate index: the operator class must match the operator (<=> is cosine)
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);          -- WITH (m = 16, ef_construction = 64)
SET hnsw.ef_search = 100;                                                -- more recall, slower; default 40

-- An ordinary B-tree index on a column you filter by often
CREATE INDEX ON chunks (access);
```

| Distance | Operator | Index operator class | Notes |
|---|---|---|---|
| Cosine distance | `<=>` | `vector_cosine_ops` | the usual choice for text embeddings |
| Negative inner product | `<#>` | `vector_ip_ops` | multiply by -1 for the inner product; fastest on normalized vectors |
| L2 (Euclidean) | `<->` | `vector_l2_ops` | |
| L1 (taxicab) | `<+>` | `vector_l1_ops` | |

**IVFFlat** is the other index type: `USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)`. Create it
**after** loading data (it trains on what's there). The README suggests `lists` = rows / 1000 up to a million
rows, and the square root of rows beyond that. `ivfflat.probes` defaults to the square root of `lists` in 1.0.

**Saving space.** A `vector(1024)` row takes 4 × 1,024 + 8 bytes; `halfvec` halves that, usually with very little
loss of recall. You can keep full vectors in the table and index a half-precision copy:
`CREATE INDEX ON chunks USING hnsw ((embedding::halfvec(1024)) halfvec_cosine_ops);`, then query with
`ORDER BY embedding::halfvec(1024) <=> $1`.

## Filters and iterative scans

An HNSW index hands rows back in (approximate) distance order. If you filter by `access = 'public'` and the
first 40 candidates are all staff pages, older pgvector versions could return fewer rows than your `LIMIT`.
**Iterative index scans** fix this by continuing the scan until enough rows pass the filter (up to
`hnsw.max_scan_tuples`, default 20,000). They're on by default for HNSW from pgvector 1.0; before 1.0 you
enabled them with `SET hnsw.iterative_scan = strict_order;`. For a filter that matches a small, fixed set,
a **partial index** is even better: `CREATE INDEX ... USING hnsw (embedding vector_cosine_ops) WHERE (access = 'staff');`

## SQL safety

Never paste request data into SQL. Values go in **parameters** (`%(name)s` in psycopg), and anything that can't be
a parameter, such as a column name, comes from an **allow-list** in your code. The store below refuses any
filter key it doesn't know, so a crafted key like `access; DROP TABLE chunks; --` raises an error.

## Worked example: one store interface, two backends

Install the client libraries (`pgvector` and `psycopg[binary]`, about 3 MB). `MemoryStore` runs in the tests;
`PgStore` talks to Postgres with the same methods, and the rest of the lab doesn't care which one it gets.

```python
# store.py: where chunks live. MemoryStore for tests; PgStore keeps them in Postgres with pgvector.
import os
from datetime import date

import numpy as np

from index import FlatIndex, Hit

FILTER_COLUMNS = {"doc_id", "section", "access"}      # allow-list: a filter key never comes from the user

SCHEMA = [
    "CREATE EXTENSION IF NOT EXISTS vector",
    """CREATE TABLE IF NOT EXISTS chunks (
        id text PRIMARY KEY,
        doc_id text NOT NULL,
        title text NOT NULL,
        section text NOT NULL,
        access text NOT NULL,
        updated date NOT NULL,
        text text NOT NULL,
        embedding vector({dim}) NOT NULL,
        tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', text)) STORED
    )""",
    "CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding vector_cosine_ops)",
    "CREATE INDEX IF NOT EXISTS chunks_access_idx ON chunks (access)",
    "CREATE INDEX IF NOT EXISTS chunks_tsv_idx ON chunks USING gin (tsv)",
]


def where_sql(where: dict | None) -> tuple[str, dict]:
    """{"access": ["public"], "section": "billing"} -> (" WHERE access = ANY(%(w0)s) AND section = %(w1)s", params).
    Column names come from the allow-list; values are always sent as parameters, never pasted into SQL."""
    parts, params = [], {}
    for n, (key, wanted) in enumerate((where or {}).items()):
        if key not in FILTER_COLUMNS:
            raise ValueError(f"can't filter on {key!r}")
        name = f"w{n}"
        if isinstance(wanted, (list, tuple, set)):
            parts.append(f"{key} = ANY(%({name})s)")
            params[name] = list(wanted)
        else:
            parts.append(f"{key} = %({name})s")
            params[name] = wanted
    return (" WHERE " + " AND ".join(parts) if parts else ""), params


def search_sql(where: dict | None) -> tuple[str, dict]:
    clause, params = where_sql(where)
    sql = ("SELECT id, doc_id, title, section, access, updated, text, 1 - (embedding <=> %(q)s) AS score "
           f"FROM chunks{clause} ORDER BY embedding <=> %(q)s LIMIT %(k)s")
    return sql, params


class MemoryStore:
    """Same interface as PgStore, kept in a dict. Used by the tests."""

    def __init__(self, dim: int):
        self.dim, self.rows = dim, {}

    def __len__(self):
        return len(self.rows)

    def upsert(self, chunks: list[dict], vectors) -> None:
        for chunk, vector in zip(chunks, vectors):
            self.rows[chunk["id"]] = (np.asarray(vector, dtype=np.float32), dict(chunk))

    def delete_doc(self, doc_id: str) -> int:
        gone = [cid for cid, (_, meta) in self.rows.items() if meta["doc_id"] == doc_id]
        for cid in gone:
            del self.rows[cid]
        return len(gone)

    def search(self, query, k: int = 5, where: dict | None = None) -> list[Hit]:
        where_sql(where)                                      # same rules as Postgres: unknown keys are refused
        index = FlatIndex(self.dim)
        if self.rows:
            ids = list(self.rows)
            index.add(ids, np.vstack([self.rows[i][0] for i in ids]), [self.rows[i][1] for i in ids])
        return index.search(query, k, where)


class PgStore:
    """Postgres + pgvector. Reads DATABASE_URL; the password comes from PGPASSWORD, never from code."""

    def __init__(self, dim: int, url: str | None = None):
        import psycopg
        from pgvector import Vector
        from pgvector.psycopg import register_vector

        self.Vector = Vector
        url = url or os.environ.get("DATABASE_URL", "postgresql://postgres@localhost:5432/postgres")
        self.conn = psycopg.connect(url, autocommit=True)
        self.conn.execute(SCHEMA[0])                          # the vector type must exist before register_vector
        register_vector(self.conn)
        for statement in SCHEMA[1:]:
            self.conn.execute(statement.format(dim=dim))

    def __len__(self):
        return self.conn.execute("SELECT count(*) FROM chunks").fetchone()[0]

    def upsert(self, chunks: list[dict], vectors) -> None:
        rows = [{**{k: c[k] for k in ("id", "doc_id", "title", "section", "access", "text")},
                 "updated": date.fromisoformat(c["updated"]), "embedding": self.Vector(np.asarray(v))}
                for c, v in zip(chunks, vectors)]
        with self.conn.cursor() as cur:
            cur.executemany(
                """INSERT INTO chunks (id, doc_id, title, section, access, updated, text, embedding)
                   VALUES (%(id)s, %(doc_id)s, %(title)s, %(section)s, %(access)s, %(updated)s, %(text)s, %(embedding)s)
                   ON CONFLICT (id) DO UPDATE SET doc_id = EXCLUDED.doc_id, title = EXCLUDED.title,
                       section = EXCLUDED.section, access = EXCLUDED.access, updated = EXCLUDED.updated,
                       text = EXCLUDED.text, embedding = EXCLUDED.embedding""", rows)

    def delete_doc(self, doc_id: str) -> int:
        return self.conn.execute("DELETE FROM chunks WHERE doc_id = %(d)s", {"d": doc_id}).rowcount

    def search(self, query, k: int = 5, where: dict | None = None) -> list[Hit]:
        sql, params = search_sql(where)
        rows = self.conn.execute(sql, {**params, "q": self.Vector(np.asarray(query)), "k": k}).fetchall()
        return [Hit(r[0], float(r[7]), {"id": r[0], "doc_id": r[1], "title": r[2], "section": r[3], "access": r[4],
                                        "updated": r[5].isoformat(), "text": r[6]}) for r in rows]
```

```python
# test_store.py
import os

import pytest

from chunks import chunk_all
from corpus import DOCS
from embed import FakeEmbedder
from store import MemoryStore, PgStore, search_sql, where_sql


def fill(store):
    emb = FakeEmbedder()
    chunks = chunk_all(DOCS)
    store.upsert(chunks, emb.embed([c["text"] for c in chunks]))
    return store, emb


def test_where_sql_uses_parameters():
    sql, params = where_sql({"access": ["public"], "section": "billing"})
    assert sql == " WHERE access = ANY(%(w0)s) AND section = %(w1)s"
    assert params == {"w0": ["public"], "w1": "billing"}
    assert where_sql(None) == ("", {})


def test_unknown_filter_key_is_refused():
    with pytest.raises(ValueError):
        where_sql({"access; DROP TABLE chunks; --": "x"})


def test_search_sql_orders_by_cosine_distance():
    sql, _ = search_sql({"access": "public"})
    assert "ORDER BY embedding <=> %(q)s LIMIT %(k)s" in sql
    assert "1 - (embedding <=> %(q)s) AS score" in sql


def test_memory_store_search_and_filter():
    store, emb = fill(MemoryStore(256))
    hits = store.search(emb.embed(["staff discount code"])[0], k=3, where={"access": "public"})
    assert hits and all(h.meta["access"] == "public" for h in hits)


def test_upsert_replaces_and_delete_removes():
    store, emb = fill(MemoryStore(256))
    before = len(store)
    fill(store)                                              # same ids again: no duplicates
    assert len(store) == before
    removed = store.delete_doc("deposit")
    assert removed >= 1 and len(store) == before - removed


@pytest.mark.skipif(not os.environ.get("DATABASE_URL"), reason="needs Postgres with pgvector (see the lesson)")
def test_postgres_round_trip():
    store, emb = fill(PgStore(256))
    hits = store.search(emb.embed(["When is my deposit released?"])[0], k=3, where={"access": "public"})
    assert hits[0].meta["doc_id"] == "deposit"
```

Without `DATABASE_URL` set, the Postgres test is **skipped** and the other five run. The `tsv` column, a
full-text search version of the text that Postgres keeps up to date, is for hybrid search in lesson D8.
`PgStore` was checked here against a fake connection to make sure every `%(name)s` placeholder gets a value;
it has **not** been run against a real Postgres in this course's checks.

## Common mistakes

- Mismatched operator and operator class, so `EXPLAIN` shows a sequential scan instead of the HNSW index.
- Creating an IVFFlat index on an empty table: it trains on nothing.
- Using `<#>` and sorting descending: it's already negative, so ascending is correct.
- A `vector(1536)` column for a model that returns 1,024 numbers: every insert fails. The dimension is part of the type.
- Exposing Postgres on all network interfaces with a weak password. Bind to `127.0.0.1` locally.
- Building filters with f-strings from request data (SQL injection).

## Interview questions

**1. How do you store and search embeddings in Postgres?**
Install pgvector, add a `vector(n)` column, insert embeddings as parameters, and query with
`ORDER BY embedding <=> $1 LIMIT k`. Add an HNSW index with the operator class that matches the distance.

**2. HNSW or IVFFlat in pgvector?**
HNSW for better recall and speed and no training step, at the cost of slower builds and more memory. IVFFlat
builds faster and uses less memory but must be created after loading data, and recall depends on probes.

**3. How do filters work with a vector index?**
The filter is a normal WHERE clause. With an approximate index, rows come back in distance order and the filter
is applied as they arrive; iterative scans keep going until LIMIT rows pass. Selective filters can use B-tree
or partial indexes.

**4. How would you reduce the storage of 10 million 1,536-dimensional vectors?**
Use halfvec (half the bytes) for the column or an expression index, reduce dimensions if the model supports it,
or use binary quantization with re-scoring. Then measure recall again.

**5. How do you keep vector queries safe from SQL injection?**
Pass every value, including the query vector, as a parameter; take column names only from an allow-list; never
format request data into SQL.

## Predict the output

```python
import numpy as np

a = np.array([1.0, 0.0])
b = np.array([0.6, 0.8])
cosine_distance = 1 - a @ b          # what <=> returns
negative_ip = -(a @ b)               # what <#> returns
l2 = np.linalg.norm(a - b)           # what <-> returns
print(round(float(cosine_distance), 2), round(float(negative_ip), 2), round(float(l2) ** 2, 2))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.4 -0.6 0.8
```

For normalized vectors, cosine distance is 1 - 0.6 = 0.4, the negative inner product is -0.6, and the squared L2
distance is 2 × 0.4 = 0.8. All three put the same rows first when sorted ascending.
