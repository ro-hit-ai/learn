# FastAPI basics: routes, parameters, bodies and response models

## 5-minute revision card

**Key rules**

- `app = FastAPI()`, then `@app.get("/path")` / `@app.post("/path")` on a function. Return a dict or a model; FastAPI sends JSON.
- A parameter that's in the path (`/notes/{note_id}`) is a **path parameter**; any other simple parameter is a **query parameter**.
- A parameter typed as a Pydantic model is the **JSON body**, validated automatically. Bad input gets a 422 with details.
- `response_model=NoteOut` filters and validates what you send back; `status_code=201` for creation.
- `/docs` is a free, interactive API page generated from your code.

**3 gotchas**

- Route order matters: `/notes/latest` must be declared **before** `/notes/{note_id}`, or "latest" is parsed as an id (422).
- Returning a database object with secret fields: without a `response_model`, everything leaks.
- `uvicorn main:app` means "file `main.py`, variable `app`". Run it from the project folder.

**3 interview one-liners**

- *Why FastAPI for AI services?* Type hints give validation, docs and editor help for free, and it's async-native, which suits slow LLM calls.
- *What is a 422?* "Unprocessable entity": the request was well-formed JSON but failed validation.
- *What does uvicorn do?* It's the ASGI server: it handles connections and passes requests to your FastAPI app.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

FastAPI is a **receptionist with a rulebook**. Each route is a door with a sign: "POST /notes, bring a title and
an optional body". The receptionist checks every visitor against the sign (types, required fields, limits),
turns away wrong ones with a precise note (422), and only lets valid requests reach your function. On the way out,
the `response_model` is the second check: only the fields you promised leave the building.

You've built this in Express: routes, controllers, zod validation. FastAPI folds the validation and the docs into
the function signature.

## Coming from Express

| Express | FastAPI |
|---|---|
| `app.get("/notes/:id", (req, res) => ...)` | `@app.get("/notes/{note_id}")` + `def get_note(note_id: int):` |
| `req.params.id` (a string) | `note_id: int` (converted and validated) |
| `req.query.tag` | `tag: str \| None = None` |
| `req.body` + zod | `note: NoteIn` (a Pydantic model) |
| `res.status(201).json(x)` | `status_code=201`, `return x` |
| `res.status(404).json({...})` | `raise HTTPException(404, "...")` |
| Swagger setup by hand | `/docs` for free |
| `node server.js` | `uvicorn main:app --reload` |

## The notes API

```python
# main.py
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Query, status
from pydantic import BaseModel, Field

app = FastAPI(title="Notes API", version="0.1.0")


class NoteIn(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    body: str = ""
    tags: list[str] = Field(default_factory=list)


class NoteOut(NoteIn):
    id: int
    created_at: datetime


NOTES: dict[int, NoteOut] = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(note: NoteIn):
    note_id = len(NOTES) + 1
    saved = NoteOut(id=note_id, created_at=datetime.now(timezone.utc), **note.model_dump())
    NOTES[note_id] = saved
    return saved


@app.get("/notes/{note_id}", response_model=NoteOut)
def get_note(note_id: int):
    if note_id not in NOTES:
        raise HTTPException(status_code=404, detail="Note not found")
    return NOTES[note_id]


@app.get("/notes", response_model=list[NoteOut])
def list_notes(tag: str | None = None, limit: int = Query(10, ge=1, le=100)):
    notes = [n for n in NOTES.values() if tag is None or tag in n.tags]
    return notes[:limit]


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", reload=True)
```

Read each signature:

- `create_note(note: NoteIn)`: a model, so it's the JSON body. Missing `title` → 422 before your code runs.
- `get_note(note_id: int)`: in the path, converted to `int`. `/notes/abc` → 422.
- `list_notes(tag, limit)`: not in the path, so query parameters: `/notes?tag=ai&limit=5`. `Query(ge=1, le=100)` adds limits.

The `if __name__ == "__main__":` block lets you start the server with `python main.py`. `reload=True` restarts it
when you save a file, like `node --watch`.

## /docs

Run the app and open `http://127.0.0.1:8000/docs`. Every route is listed with its parameters and body schema, and
"Try it out" sends real requests. The raw description is at `/openapi.json`; many tools (including LLM tool-calling
setups) can read it.

## Testing with TestClient

```python
# test_main.py
import pytest
from fastapi.testclient import TestClient

from main import NOTES, app

client = TestClient(app)


@pytest.fixture(autouse=True)
def empty_store():
    NOTES.clear()


def test_create_and_read():
    r = client.post("/notes", json={"title": "RAG", "tags": ["ai"]})
    assert r.status_code == 201
    note_id = r.json()["id"]
    assert client.get(f"/notes/{note_id}").json()["title"] == "RAG"


def test_validation_and_404():
    assert client.post("/notes", json={"title": ""}).status_code == 422
    assert client.get("/notes/999").status_code == 404


def test_filter_by_tag():
    client.post("/notes", json={"title": "a", "tags": ["ai"]})
    client.post("/notes", json={"title": "b", "tags": ["web"]})
    assert [n["title"] for n in client.get("/notes", params={"tag": "ai"}).json()] == ["a"]
```

`TestClient` calls your app directly, without a real server or network. The `autouse` fixture empties the
in-memory store before each test, so tests don't depend on each other. (Module B's testing topic goes deeper.)

## Worked example: why response_model matters

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

class UserOut(BaseModel):
    id: int
    name: str

app = FastAPI()
USERS = {1: {"id": 1, "name": "Asha", "password_hash": "x9$..."}}

@app.get("/leaky/{uid}")
def leaky(uid: int):
    return USERS[uid]

@app.get("/safe/{uid}", response_model=UserOut)
def safe(uid: int):
    return USERS[uid]

client = TestClient(app)
print(client.get("/leaky/1").json())     # includes password_hash
print(client.get("/safe/1").json())      # {'id': 1, 'name': 'Asha'}
```

The response model is a contract: only the declared fields go out, whatever the function returns. In an LLM app
that's how you stop internal prompts, scores or keys from leaking into API responses.

## Common mistakes

- Declaring `/notes/{note_id}` before `/notes/latest`.
- Putting a Pydantic model in a GET route and expecting it in the query string (models are bodies).
- No `response_model`, so internal fields leak.
- Global in-memory dicts in real apps: they vanish on restart and aren't shared between server processes. Fine for learning; use a database for real data.
- Running `uvicorn` from the wrong folder: "Could not import module main".

## Interview questions

**1. How does FastAPI decide where a parameter comes from?**
Names in the path template are path parameters; Pydantic model parameters are the body; other simple types are query parameters. `Query`, `Path`, `Body` and `Header` make it explicit.

**2. What happens when the request body is invalid?**
FastAPI responds with 422 and a list of errors (location, message, type) before your function runs.

**3. What is `response_model` for?**
It validates and filters the response to the declared fields, documents the response in OpenAPI, and prevents accidental leaks.

**4. What is ASGI and where does uvicorn fit?**
ASGI is the async interface between Python web servers and apps. Uvicorn is an ASGI server that accepts HTTP connections and calls the FastAPI app.

**5. How do you test FastAPI routes?**
With `fastapi.testclient.TestClient(app)`, which sends requests to the app in-process; pytest fixtures reset state between tests.

## Predict the output

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/items/{item_id}")
def read(item_id: int, q: str | None = None, limit: int = 10):
    return {"id": item_id, "q": q, "limit": limit}

client = TestClient(app)
print(client.get("/items/5?limit=3").json())
print(client.get("/items/abc").status_code)
print(client.get("/nope").status_code)
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{'id': 5, 'q': None, 'limit': 3}
422
404
```

`"5"` becomes the int `5`, the missing `q` uses its default, and `limit` comes from the query string. `"abc"` can't
be an int, so validation fails with 422. A path that matches no route is a 404.
