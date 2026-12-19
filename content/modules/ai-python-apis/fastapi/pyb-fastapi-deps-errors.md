# FastAPI dependencies, errors, middleware and CORS

## 5-minute revision card

**Key rules**

- `Depends(func)` runs `func` for each request and passes its result in: settings, a database session, an LLM client, the current user.
- `app.dependency_overrides[get_client] = lambda: FakeClient()` swaps a dependency in tests.
- `raise HTTPException(status_code=404, detail="...")` for simple errors; `@app.exception_handler(MyError)` to control the error format.
- `@app.middleware("http")` wraps every request: timing, request ids, logging.
- Browsers block cross-origin calls unless the API sends CORS headers: add `CORSMiddleware` with an explicit list of origins.

**3 gotchas**

- `Depends(get_client())` (with brackets) calls it once at import. Pass the function: `Depends(get_client)`.
- `allow_origins=["*"]` together with cookies or credentials doesn't work, and is too open anyway.
- Forgetting to clear `dependency_overrides` after a test leaks the fake into other tests.

**3 interview one-liners**

- *What is dependency injection here?* The route declares what it needs; FastAPI builds and passes it, so tests can pass something else.
- *Why one error shape?* Clients (and your own front end) can handle every error the same way.
- *What is CORS?* A browser rule: a page from one origin may only read responses from another origin if that server says it's allowed.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A dependency is a **tray the kitchen prepares before the chef starts**: the right knife, today's settings, the
LLM client. The route just says "I need a client" and the tray arrives. In tests you put a **toy client** on the
tray instead, and the chef never knows.

Exception handlers are the **complaints desk**: whatever went wrong inside, the customer always gets the same
kind of slip. Middleware is the **door**: everyone passes through it on the way in and out, so it's where you stamp
a request id and start a timer.

## Coming from Express

| Express | FastAPI |
|---|---|
| `app.use(middleware)` | `@app.middleware("http")` or `app.add_middleware(...)` |
| `req.user` set by auth middleware | `user = Depends(get_current_user)` |
| Error-handling middleware `(err, req, res, next)` | `@app.exception_handler(SomeError)` |
| `cors()` package | `CORSMiddleware` (built in) |
| Module mocking in Jest | `app.dependency_overrides` |

This app's own server uses an `AppError` class and the shape `{ error: { code, message } }`. The lab builds the
same thing in Python.

## Dependencies

```python
from typing import Annotated, Protocol

from fastapi import Depends, FastAPI, Header

class ChatClient(Protocol):
    def complete(self, prompt: str) -> str: ...

class FakeClient:
    def complete(self, prompt: str) -> str:
        return f"(fake) You asked: {prompt}"

def get_client() -> ChatClient:
    return FakeClient()                 # later: build the real client from settings

Client = Annotated[ChatClient, Depends(get_client)]

app = FastAPI()

@app.post("/ask")
def ask(question: str, client: Client):
    return {"answer": client.complete(question)}
```

`Annotated[Type, Depends(...)]` is the modern style: define `Client` once and reuse it in every route. Dependencies
can depend on other dependencies (a client that needs settings), and FastAPI caches each one per request.

A dependency can also **reject** a request, for example by checking a header:

```python
API_KEYS = {"dev-key-123"}       # demo only: load real keys from settings

def require_key(x_api_key: Annotated[str | None, Header()] = None) -> str:
    if x_api_key not in API_KEYS:
        raise AppError(401, "UNAUTHORIZED", "Missing or wrong X-API-Key header")
    return x_api_key
```

`x_api_key` reads the `X-API-Key` header (underscores become dashes).

## Errors in one shape

```python
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

class AppError(Exception):
    def __init__(self, status: int, code: str, message: str):
        self.status, self.code, self.message = status, code, message

@app.exception_handler(AppError)
async def handle_app_error(request: Request, exc: AppError):
    return JSONResponse(status_code=exc.status, content={"error": {"code": exc.code, "message": exc.message}})

@app.exception_handler(RequestValidationError)
async def handle_validation(request: Request, exc: RequestValidationError):
    details = [{"loc": list(e["loc"]), "msg": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"error": {"code": "VALIDATION", "message": "Invalid request", "details": details}})
```

Now 401s, 404s and 422s all look the same to a client. `HTTPException` still works for quick cases; it produces
FastAPI's default `{"detail": ...}` shape unless you add a handler for it too.

## Middleware

```python
import time
import uuid

@app.middleware("http")
async def add_request_id(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)                 # the route runs here
    response.headers["X-Request-Id"] = uuid.uuid4().hex[:8]
    response.headers["X-Elapsed-Ms"] = f"{(time.perf_counter() - start) * 1000:.1f}"
    return response
```

Log the request id with every line about that request, and return it to the client: when a user reports a
problem, the id finds the right log lines. You'll use this in "Tracing" and "Deploy" in module F.

## CORS

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],     # your front end's origin, exactly
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-API-Key"],
)
```

CORS only affects browsers. `curl`, Python scripts and server-to-server calls ignore it, which is why "it works in
Postman but not in my React app" is usually a CORS problem.

## Worked example: test with a scripted client

```python
# test_app.py
from fastapi.testclient import TestClient

from app import app, get_client

class ScriptedClient:
    def __init__(self, reply):
        self.reply, self.prompts = reply, []

    def complete(self, prompt):
        self.prompts.append(prompt)
        return self.reply

client = TestClient(app)
KEY = {"X-API-Key": "dev-key-123"}

def test_ask_uses_the_client():
    fake = ScriptedClient("42")
    app.dependency_overrides[get_client] = lambda: fake
    try:
        r = client.post("/ask", json={"question": "Meaning of life?"}, headers=KEY)
    finally:
        app.dependency_overrides.clear()
    assert r.json() == {"answer": "42"}
    assert fake.prompts == ["Meaning of life?"]

def test_missing_key():
    r = client.post("/ask", json={"question": "hi"})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "UNAUTHORIZED"

def test_validation_shape():
    r = client.post("/ask", json={"question": ""}, headers=KEY)
    assert r.status_code == 422
    assert r.json()["error"]["details"][0]["loc"] == ["body", "question"]

def test_request_id_header():
    assert len(client.post("/ask", json={"question": "hi"}, headers=KEY).headers["X-Request-Id"]) == 8
```

The test checks two things about the fake: what came back **and** what the route sent to it. That second check
catches bugs where your prompt-building code is wrong, which matters a lot once prompts get complex.

## Common mistakes

- Creating clients or database connections inside every route instead of in a dependency.
- Calling the dependency (`Depends(get_client())`).
- Returning `{"error": ...}` with status 200. Use the right status code.
- Logging API keys from headers in middleware.
- Overly broad CORS: `allow_origins=["*"]` on an API that uses cookies or keys.

## Interview questions

**1. How does `Depends` help testing?**
Routes receive their collaborators from dependencies, so a test can replace any of them with `app.dependency_overrides`, for example a fake LLM client or an in-memory database.

**2. How do you make all errors consistent?**
Define an application error class and register exception handlers for it and for `RequestValidationError` (and optionally `HTTPException`) that all return the same JSON shape.

**3. What's middleware good for, and what isn't it good for?**
Cross-cutting concerns on every request: ids, timing, logging, headers. Not route-specific logic or anything that needs the parsed, validated body; use dependencies for that.

**4. Why does a request work from curl but fail from the browser?**
Usually CORS: the browser blocks reading a cross-origin response unless the server returns `Access-Control-Allow-Origin` for that origin.

**5. How would you protect an endpoint with an API key?**
A dependency reads the header, compares it with keys from settings (in constant time for real systems), and raises a 401 error if it doesn't match.

## Predict the output

```python
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

app = FastAPI()

def get_user():
    return "real-user"

@app.get("/me")
def me(user: Annotated[str, Depends(get_user)]):
    if user == "banned":
        raise HTTPException(status_code=403, detail="banned")
    return {"user": user}

client = TestClient(app)
print(client.get("/me").json())
app.dependency_overrides[get_user] = lambda: "banned"
r = client.get("/me")
print(r.status_code, r.json())
app.dependency_overrides.clear()
print(client.get("/me").json()["user"])
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
{'user': 'real-user'}
403 {'detail': 'banned'}
real-user
```

The override replaces `get_user` for every request until it's cleared. `HTTPException` produces FastAPI's default
`{"detail": ...}` body, because this app has no custom handler.
