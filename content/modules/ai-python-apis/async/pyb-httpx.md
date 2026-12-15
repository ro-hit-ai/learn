# HTTP with httpx: clients, timeouts, errors, streaming and fake transports

## 5-minute revision card

**Key rules**

- Create one `httpx.Client()` (or `AsyncClient()`) and reuse it: it keeps connections open between requests.
- Always set a timeout: `httpx.Client(timeout=10.0)`. httpx's default is 5 s; LLM calls often need more.
- `response.raise_for_status()` turns 4xx/5xx responses into `httpx.HTTPStatusError`.
- Network problems raise `httpx.RequestError` subclasses (`ConnectError`, `ReadTimeout`...).
- `httpx.MockTransport(handler)` makes a client that never touches the network. Perfect for tests.

**3 gotchas**

- A 404 or 500 is **not** an exception until you call `raise_for_status()`. Check it.
- `response.json()` fails on non-JSON bodies (HTML error pages). Check the status first.
- Creating a new client per request in a loop: slow, and it can exhaust connections.

**3 interview one-liners**

- *Why httpx and not requests?* Same friendly API, plus async support, HTTP/2 and pluggable transports for testing.
- *4xx vs 5xx?* 4xx: your request is wrong (don't retry, except 408/429); 5xx: the server failed (retry with backoff).
- *Why a shared client?* Connection pooling: TLS handshakes are expensive, so reusing connections saves time.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

A `Client` is a **phone with a speed-dial list**. Making the first call dials and connects (slow); later calls to
the same number reuse the line (fast). Timeouts are hanging up if nobody answers. `raise_for_status()` is
listening to what the other side said: "200, here you go" is fine; "429, call back later" or "500, we're broken"
needs action.

Every LLM SDK you'll use (OpenAI-style, Anthropic, Ollama's API) is built on an HTTP client like this. Knowing
httpx means you can debug them, and call any API that has no SDK.

## Coming from JavaScript

| JavaScript (`fetch`) | Python (httpx) |
|---|---|
| `await fetch(url)` | `client.get(url)` / `await client.get(url)` |
| `fetch(url, {method: "POST", body: JSON.stringify(d), headers: {...}})` | `client.post(url, json=d, headers={...})` |
| `if (!res.ok) throw ...` | `res.raise_for_status()` |
| `await res.json()` | `res.json()` |
| `AbortSignal.timeout(5000)` | `timeout=5.0` |
| `new URLSearchParams({q: "x"})` | `params={"q": "x"}` |

## Requests

```python
import httpx

with httpx.Client(base_url="https://api.github.com", timeout=10.0,
                  headers={"User-Agent": "learning-httpx"}) as client:
    r = client.get("/repos/python/cpython")
    r.raise_for_status()
    repo = r.json()
    print(repo["full_name"], repo["stargazers_count"] > 0)

    r = client.get("/search/repositories", params={"q": "httpx", "per_page": 3})
    print(r.url)          # the full URL, with the query string built for you
```

For POST requests with a JSON body: `client.post("/v1/things", json={"name": "x"})`. httpx sets the
`Content-Type: application/json` header for you.

## Errors

```python
def get_json(client, path):
    try:
        r = client.get(path)
        r.raise_for_status()
        return r.json()
    except httpx.HTTPStatusError as e:
        status = e.response.status_code
        if status == 429 or status >= 500:
            raise                                  # worth retrying, by the caller
        raise ValueError(f"{path}: HTTP {status}") from e
    except httpx.RequestError as e:
        raise ConnectionError(f"could not reach {e.request.url}") from e
```

Two families: **the server answered badly** (`HTTPStatusError`, has `.response`) and **no proper answer at all**
(`RequestError`: DNS failure, refused connection, timeout).

## Async client

```python
import asyncio
import httpx

async def main():
    async with httpx.AsyncClient(timeout=10.0) as client:
        urls = ["https://example.com", "https://www.python.org"]
        responses = await asyncio.gather(*(client.get(u) for u in urls))
        print([r.status_code for r in responses])

asyncio.run(main())
```

Same methods, with `await`. Combine with the Semaphore from the previous lesson for big batches.

## Streaming responses

```python
with httpx.Client(timeout=10.0) as client:
    with client.stream("GET", "https://www.python.org") as r:
        size = 0
        for chunk in r.iter_bytes():        # pieces arrive while the download is still going
            size += len(chunk)
print(size, "bytes")
```

`iter_lines()` gives you lines as they arrive. LLM APIs stream their replies as **server-sent events**: lines like
`data: {...}`. You'll parse those in module C.

## Testing without the network: MockTransport

```python
def handler(request: httpx.Request) -> httpx.Response:
    if request.url.path == "/repos/python/cpython":
        return httpx.Response(200, json={"full_name": "python/cpython", "stargazers_count": 1})
    return httpx.Response(404, json={"message": "Not Found"})

client = httpx.Client(transport=httpx.MockTransport(handler), base_url="https://api.github.com")
print(client.get("/repos/python/cpython").json()["full_name"])     # python/cpython
print(client.get("/repos/nobody/nothing").status_code)             # 404
```

Your code receives a normal client, so it can't tell the difference. That's the same idea as the fake LLM
client: **pass the dependency in**, and tests pass a fake.

## Worked example: the lab's client module

```python
# repo_client.py
import httpx

class RepoNotFound(Exception):
    pass

def make_client(transport=None):
    return httpx.Client(base_url="https://api.github.com", timeout=10.0,
                        headers={"User-Agent": "learning-httpx"}, transport=transport)

def repo_summary(client, owner, name):
    r = client.get(f"/repos/{owner}/{name}")
    if r.status_code == 404:
        raise RepoNotFound(f"{owner}/{name}")
    r.raise_for_status()
    data = r.json()
    return {"name": data["full_name"], "stars": data["stargazers_count"], "language": data.get("language")}
```

`make_client` accepts a `transport`, so tests can pass a `MockTransport` and the real program passes nothing.
`repo_summary` returns only the fields you need, so the rest of the program doesn't depend on GitHub's full format.

## Common mistakes

- Forgetting `raise_for_status()` and then crashing on `r.json()["key"]` of an error body.
- No timeout, or a timeout that's too short for slow LLM calls.
- Building query strings by hand (`url + "?q=" + text`): use `params=` so special characters are encoded.
- Logging full requests, including `Authorization` headers with API keys.
- Hitting the real API in unit tests: slow, flaky, and it can cost money.

## Interview questions

**1. How do you handle errors from an HTTP call?**
Set a timeout, call `raise_for_status()`, catch `HTTPStatusError` (inspect the status: retry 429/5xx, report 4xx) and `RequestError` (network problems, usually retryable).

**2. Why reuse a single client?**
It pools connections, so later requests skip the TCP and TLS setup. It also centralises base URL, headers and timeouts.

**3. How do you test code that calls an external API?**
Inject the client and give tests one backed by `httpx.MockTransport` (or a fake object), returning canned responses, including error cases.

**4. What's the difference between a connect timeout and a read timeout?**
Connect: how long to wait to establish the connection. Read: how long to wait for data once connected. `httpx.Timeout` sets them separately.

**5. When would you stream a response?**
For large downloads or when data arrives gradually, like LLM token streams, so you can process or display it before it's complete.

## Predict the output

```python
import httpx

def handler(request):
    if request.method == "POST":
        return httpx.Response(201, json={"got": request.read().decode()})
    return httpx.Response(500)

client = httpx.Client(transport=httpx.MockTransport(handler))
r = client.post("https://x.test/items", json={"a": 1})
print(r.status_code, r.json()["got"])
r = client.get("https://x.test/items")
print(r.status_code, r.is_success)
try:
    r.raise_for_status()
except httpx.HTTPStatusError:
    print("raised")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
201 {"a":1}
500 False
raised
```

httpx serialises `json=` compactly (no spaces). The 500 response is returned normally; only
`raise_for_status()` turns it into an exception.
