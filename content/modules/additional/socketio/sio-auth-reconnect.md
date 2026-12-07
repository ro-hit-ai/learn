# Authentication and reconnection

## 5-minute revision card

**Key rules**

- Check who is connecting **once**, in `io.use((socket, next) => ...)`, before `connection` fires.
- Read a token from `socket.handshake.auth` or, for httpOnly cookies, from the handshake's cookie header.
- Reject with `next(new Error('unauthorized'))`; the client gets a `connect_error` with that message.
- Store who it is on `socket.data` (for example `socket.data.userId`).
- The client reconnects by itself after network drops, with growing delays; not after the server kicks it or refuses it.

**3 gotchas**

- After a `connect_error` from your middleware, the client does **not** retry on its own (`socket.active` is false).
- After `socket.disconnect()` on the server (reason `io server disconnect`), the client does not reconnect either.
- `socket.id` changes on every reconnect: never use it as a user id.

**3 interview one-liners**

- *Where to authenticate?* In connection middleware, during the handshake.
- *Why not trust event data for identity?* The client controls it; identity comes from the verified token.
- *Reconnection backoff?* Wait longer after each failed attempt, with some randomness, so clients don't all retry at once.

---

**Track:** Core · **Additional**. Uses the JWT and cookie ideas from the authentication lessons.

## Mental model

The handshake is the **door check at a club**: show your wristband once at the door (middleware) and you get a stamp (`socket.data.userId`) that staff inside trust. If you step out because the signal dropped, you're let back in automatically; if the bouncer threw you out, you have to come back and ask.

## Server: connection middleware

```js
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';

io.engine.use(cookieParser());   // Express-style middleware for the handshake request

io.use((socket, next) => {
  const token = socket.handshake.auth.token ?? socket.request.cookies?.token;
  try {
    socket.data.userId = jwt.verify(token, process.env.JWT_SECRET).sub;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.data.userId}`);
  socket.emit('hello', socket.data.userId);
});
```

## Client

```js
// with a token you can read in JavaScript
const socket = io('http://localhost:3000', { auth: { token } });

// with this course's httpOnly cookie: the browser sends it if credentials are allowed
const socket = io('http://localhost:3000', { withCredentials: true });
// (the server's cors option then needs { origin: 'http://localhost:5173', credentials: true })

socket.on('connect_error', (err) => {
  console.log(err.message);   // 'unauthorized'
  if (!socket.active) {
    // refused by the server: log in again, then call socket.connect()
  }
});
```

In this lesson the token and the cookie header were tested from Node clients. The browser `withCredentials` path is **not run** here; it relies on the same CORS rules as `fetch` with credentials.

## Reconnection

Defaults: reconnect forever, first wait about 1 s, doubling up to 5 s, with 50% randomness. You can tune them:

```js
const socket = io(URL, { reconnectionDelay: 1000, reconnectionDelayMax: 5000 });

socket.io.on('reconnect_attempt', (n) => console.log('trying again', n));
socket.io.on('reconnect', (n) => console.log('back after', n, 'attempts'));
socket.on('disconnect', (reason) => console.log(reason, 'will retry?', socket.active));
```

Tested behaviour:

| What happened | `disconnect` reason | Retries by itself? |
|---|---|---|
| connection dropped (network, server restart) | `transport close` | yes (`socket.active` true) |
| server called `socket.disconnect()` | `io server disconnect` | no |
| client called `socket.disconnect()` | `io client disconnect` | no |
| middleware refused (`connect_error`) | (never connected) | no |

## Catching up after a drop

Events sent while a client is disconnected are lost unless you handle it. Two approaches:

1. **Refetch on reconnect**: on `connect`, load the latest data over HTTP (simple and robust).
2. **Connection state recovery**: `new Server(httpServer, { connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000 } })`. After a short drop the server replays missed events and restores rooms; `socket.recovered` is true. Tested: a room event emitted during a client-side drop arrived after reconnecting. It is best-effort, so keep approach 1 as the fallback.

## Worked example: a status line

```js
const status = document.querySelector('#status');
socket.on('connect', () => { status.textContent = 'Online'; });
socket.on('disconnect', (reason) => {
  status.textContent = socket.active ? 'Reconnecting...' : 'Offline';
});
socket.on('connect_error', (err) => {
  status.textContent = err.message === 'unauthorized' ? 'Please log in again' : 'Reconnecting...';
});
```

Put the status in an element with `role="status"` so screen readers announce the changes.

## Common mistakes

- Checking the token in every event handler instead of once in `io.use`.
- Taking the user id from the event data.
- Assuming the client always reconnects (it doesn't after a kick or a refusal).
- Using `socket.id` as a user identifier.
- Long-lived tokens in the URL query string (they end up in logs).

## Interview questions

**1. How do you authenticate a Socket.IO connection?**
Verify a token or session cookie in `io.use` during the handshake and save the user on `socket.data`.

**2. What does the client see when middleware rejects it?**
A `connect_error` event with the error's message.

**3. When does the client reconnect automatically?**
After unexpected drops; not after a server-side disconnect or a middleware refusal.

**4. How do you avoid missing messages after a drop?**
Refetch on reconnect, optionally with connection state recovery.

**5. Why randomise the reconnection delay?**
So thousands of clients don't hit a restarted server at exactly the same moment.

## Predict the output

The server runs `socket.on('kick-me', () => socket.disconnect())`. A client connects, emits `kick-me`, and logs:

```js
socket.on('disconnect', (reason) => console.log(reason, socket.active));
setTimeout(() => console.log('connected again?', socket.connected), 1500);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
io server disconnect false
connected again? false
```

A server-side disconnect is deliberate, so the client does not reconnect until you call `socket.connect()`.
