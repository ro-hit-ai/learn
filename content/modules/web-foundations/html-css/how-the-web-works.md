# How the web works

Before writing HTML, it helps to know what actually happens when you type an address and press Enter.
Everything you build this month (React pages, Express APIs) plugs into this one loop: **request, response**.

## Mental model

The web is a **restaurant**. Your browser is the **customer**, a server is the **kitchen**, and HTTP is the
**order slip** format both sides agree on. DNS is the **phone book** that turns a restaurant's name into its street address.
The customer never walks into the kitchen; it sends an order and gets a plate back.

## Clients and servers

- A **client** asks for things: your browser, a phone app, `curl`, or your React app calling an API.
- A **server** is a program on a computer that is always listening, waiting for requests, and answering them.

The same computer can be both. In this course your laptop runs a client (the browser) *and* servers
(Vite on port 5173, Express on port 5050).

## What happens when you open `https://example.com/about`

1. **The URL is split up.** `https` is the protocol, `example.com` is the host, `/about` is the path.
2. **DNS lookup.** The browser asks DNS servers: "what is the IP address of `example.com`?"
   It gets back something like `93.184.215.14`. (Computers talk by IP address, not names.)
3. **Connection.** The browser connects to that IP on port 443 (the default for HTTPS) and sets up encryption (TLS).
4. **HTTP request.** It sends a short text message:
   ```http
   GET /about HTTP/1.1
   Host: example.com
   Accept: text/html
   ```
5. **HTTP response.** The server answers with a **status code**, **headers** and a **body**:
   ```http
   HTTP/1.1 200 OK
   Content-Type: text/html; charset=UTF-8

   <!doctype html><html>...</html>
   ```
6. **Rendering.** The browser reads the HTML, finds `<link>`, `<script>` and `<img>` tags, and sends **more requests**
   for each CSS file, JS file and image. Then it draws the page.

One page load is usually dozens of requests. You can watch them in DevTools: **F12, then the Network tab**.

## The parts of HTTP you'll meet every day

| Part | Examples |
|---|---|
| **Method** (what you want to do) | `GET` read, `POST` create, `PUT`/`PATCH` update, `DELETE` remove |
| **Status code** (how it went) | `200` OK, `201` Created, `301` Moved, `400` Bad request, `401` Not logged in, `404` Not found, `500` Server error |
| **Headers** (extra info) | `Content-Type`, `Authorization`, `Cookie`, `Set-Cookie` |
| **Body** (the content) | HTML, JSON, an image |

Status code families: **2xx** success, **3xx** redirect, **4xx** *you* (the client) did something wrong, **5xx** the *server* broke.

## Static pages vs APIs

- A **static** server sends files as they are (HTML, CSS, images). Your Day 2-3 landing page is static.
- An **API** server runs code and usually answers with **JSON** data instead of HTML. Your Express server in Week 3 is an API,
  and your React app in Week 2 will call it with `fetch`.

## HTTP vs HTTPS

HTTPS is HTTP inside an encrypted connection (TLS). Nobody between you and the server can read or change the data.
Browsers mark plain HTTP sites as "Not secure". Always use HTTPS in production.

## Common mistakes

- **Thinking the URL *is* the server.** The name is looked up in DNS first; if DNS fails, nothing else happens.
- **Ignoring status codes.** A page can "load" and still be a 404 or 500. Read the status in the Network tab.
- **Confusing 401 and 403.** 401 = not logged in (who are you?), 403 = logged in but not allowed.
- **Assuming one request per page.** Every image, font, CSS and JS file is its own request.
- **Mixing up frontend and backend errors.** 4xx means fix the request; 5xx means look at the server logs.

## Interview questions

**1. What happens when you type a URL into the browser and press Enter?**
DNS turns the host into an IP, the browser connects (with TLS for HTTPS), sends an HTTP request, gets a response,
then parses the HTML and requests the CSS, JS and images it references before rendering.

**2. What is DNS?**
The system that translates domain names like `example.com` into IP addresses.

**3. What is the difference between GET and POST?**
GET reads data and sends parameters in the URL; it should not change anything. POST sends data in the body to create something.

**4. What do the status code families mean?**
2xx success, 3xx redirect, 4xx client error, 5xx server error.

**5. What does HTTPS add to HTTP?**
Encryption and server identity checks through TLS, so data can't be read or altered in transit.

## Key points

- Client sends a **request**, server sends a **response**. That's the whole web.
- DNS turns names into IP addresses.
- A request has a method, path, headers and maybe a body; a response has a status, headers and a body.
- 2xx good, 3xx redirect, 4xx client's fault, 5xx server's fault.
- The Network tab in DevTools shows every request. Use it constantly.
