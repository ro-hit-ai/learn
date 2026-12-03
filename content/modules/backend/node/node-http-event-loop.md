# The http module and Node's event loop

Express is a layer over Node's `http` module. Writing one raw server shows what Express saves you.

## Mental model

Node is **one very fast waiter** serving many tables. The waiter takes an order, hands it to the kitchen, and moves on. It works brilliantly until the waiter stops to cook a slow dish personally: then **every table waits**.

## A server

```js
import http from 'node:http';

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok' }));
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(3000);
```

## Reading a body

The body arrives as a **stream** of chunks:

```js
let body = '';
for await (const chunk of req) body += chunk;
const data = JSON.parse(body || '{}');
```

## Non-blocking I/O

File, network and database work is handed to the system; your callback or promise resumes later, so one thread handles thousands of connections.

## Blocking

A long loop, a huge `JSON.parse` or `*Sync` calls freeze everyone. Heavy CPU work belongs in worker threads or another service.

## Why Express

Routing, body parsing, middleware and error handling without hand-writing all of the above.

## Common mistakes

- Forgetting `res.end()`, so the request hangs.
- Sending a response twice.
- Assuming `req.body` exists in raw http.
- Not handling invalid JSON.
- Blocking the loop with synchronous work.

## Interview questions

**1. Is Node single-threaded?**
Your JavaScript runs on one thread; I/O is handled asynchronously by the runtime and a thread pool.

**2. What is non-blocking I/O?**
Starting an operation and continuing without waiting; the result is handled later.

**3. When is Node a poor fit?**
Heavy CPU-bound work on the main thread.

**4. What is a stream?**
Data processed piece by piece as it arrives.

**5. What happens if you never call res.end?**
The client waits until it times out.

## Key points

- `createServer((req, res) => ...)`.
- Bodies are streams.
- Never block the loop.
- Always end the response once.
