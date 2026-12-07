# Socket.IO: server, client and events

## 5-minute revision card

**Key rules**

- Socket.IO keeps a two-way connection open between browser and server, like a WebSocket, plus extras.
- Both sides `emit(eventName, data)` and listen with `on(eventName, handler)`.
- `socket.emit` sends to one client, `socket.broadcast.emit` to everyone else, `io.emit` to everyone.
- Attach it to the same HTTP server as Express: `new Server(httpServer)`.
- A React app on another port needs the `cors` option.

**3 gotchas**

- Socket.IO is its own protocol: a plain `WebSocket` client can't talk to it, and its client can't talk to a plain WebSocket server.
- `app.listen()` creates its own server; use `createServer(app)` and call `listen` on that.
- Every `on` you add in a React effect needs an `off` (or a disconnect) in the cleanup.

**3 interview one-liners**

- *Socket.IO vs WebSocket?* Socket.IO adds events, rooms, acknowledgements, automatic reconnection and an HTTP fallback.
- *Broadcast?* Send to every connected client except the sender.
- *socket.id?* A random id for this connection; it changes on every reconnect.

---

**Track:** Core · **Additional**. Read the WebSockets stretch lesson first if you haven't.

## Mental model

HTTP is **post**: you send a letter and wait for a reply. Socket.IO is a **walkie-talkie channel**: once you're tuned in, anyone can speak at any moment, and you label each message with a topic (the event name) so listeners can pick what they care about.

## Server

```bash
npm install express socket.io
```

```js
// server.js
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:5173' },   // your Vite dev server
});

io.on('connection', (socket) => {
  console.log('connected', socket.id);
  socket.emit('welcome', { id: socket.id });                 // only this client

  socket.on('chat:message', (text) => {
    io.emit('chat:message', { from: socket.id, text });     // everyone, including the sender
  });

  socket.on('disconnect', (reason) => console.log('left', socket.id, reason));
});

server.listen(3000, () => console.log('http://localhost:3000'));
```

## Client

```bash
npm install socket.io-client
```

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('connect', () => console.log('connected as', socket.id));
socket.on('welcome', (data) => console.log('welcome', data));
socket.on('chat:message', (msg) => console.log('message', msg));

socket.emit('chat:message', 'hello');   // sent as soon as the connection is ready
```

Emits made before the connection is ready are **buffered** and sent when it connects.

## Who receives what

| Server code | Sender gets it | Others get it |
|---|---|---|
| `socket.emit('x')` | yes | no |
| `socket.broadcast.emit('x')` | no | yes |
| `io.emit('x')` | yes | yes |

(Tested with two clients A and B, where A triggered each line: A received `emit` and `io`; B received `broadcast` and `io`.)

## Event names and data

- Name events by area and action: `chat:message`, `room:join`, `typing:start`.
- Send plain data (objects, strings, numbers, arrays, and binary such as Buffers). A `Date` arrives as a string. A function as the **last** argument is not sent at all: it becomes an acknowledgement callback (next lesson).
- Validate everything you receive on the server, as you would a request body.

## In React

```jsx
useEffect(() => {
  const socket = io(import.meta.env.VITE_API_URL);
  const onMessage = (msg) => setMessages((all) => [...all, msg]);
  socket.on('chat:message', onMessage);
  return () => {
    socket.off('chat:message', onMessage);
    socket.disconnect();
  };
}, []);
```

React StrictMode runs effects twice in development, so without the cleanup you get two connections and every message twice. (This React snippet is **not run** in this lesson; the server and Node client above were.)

## Worked example: what the lab produces

With the server above and two clients, A sends `hello` before its connection is ready:

```text
server: connected (A)
server: connected (B)
A: connect
A: welcome
A got {"from":"A","text":"hello"}
B got {"from":"A","text":"hello"}
server: left, reason=client namespace disconnect
```

The buffered `hello` was delivered after `connect`, and `io.emit` reached both clients. When A called `socket.disconnect()`, the server saw the reason `client namespace disconnect`.

## Common mistakes

- Calling `app.listen` and attaching Socket.IO to nothing.
- Forgetting the `cors` option when the client runs on another port.
- Adding listeners on every render instead of once in an effect.
- Trusting the data in events without validation.
- Using a plain `new WebSocket()` to connect to a Socket.IO server.

## Interview questions

**1. What does Socket.IO add to WebSockets?**
Named events, rooms, acknowledgements, automatic reconnection, buffering and an HTTP long-polling fallback.

**2. Difference between socket.emit, socket.broadcast.emit and io.emit?**
Only this client; everyone except this client; everyone.

**3. Why createServer(app)?**
Express and Socket.IO must share one HTTP server so they can share the port.

**4. What happens to emits before the client connects?**
They are buffered and sent once connected.

**5. Why clean up listeners in React?**
Otherwise each effect run adds another listener and another connection.

## Predict the output

Two clients, A and B, are connected. A emits `test` three times with `'emit'`, `'broadcast'` and `'io'`. What does each client log?

```js
// server
socket.on('test', (kind) => {
  if (kind === 'emit') socket.emit('x', kind);
  if (kind === 'broadcast') socket.broadcast.emit('x', kind);
  if (kind === 'io') io.emit('x', kind);
});
// each client: socket.on('x', (k) => received.push(k));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
A received [ 'emit', 'io' ]
B received [ 'broadcast', 'io' ]
```

`socket` on the server is A's connection, so `socket.emit` goes back to A only and `socket.broadcast.emit` goes to everyone except A.
