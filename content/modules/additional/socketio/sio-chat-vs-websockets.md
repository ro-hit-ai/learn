# A chat example, and when to use plain WebSockets

## 5-minute revision card

**Key rules**

- A Socket.IO server serves its own browser client at `/socket.io/socket.io.js`.
- Save a message first, then emit it: the database is the truth, the socket is the notification.
- Validate and limit every incoming event (length, rate, membership).
- Use plain WebSockets when the other side speaks raw WebSocket, or you want the smallest standard protocol.
- Use Server-Sent Events when only the server pushes.

**3 gotchas**

- A Socket.IO client against a plain WebSocket server just times out: the protocols differ.
- Several server instances need an adapter (for example Redis) so a room spans all of them.
- Rendering message text with `innerHTML` is an XSS hole: use `textContent`.

**3 interview one-liners**

- *Socket.IO or ws?* Socket.IO for rooms, acks and reconnection out of the box; ws for raw speed, standards and non-JS clients.
- *SSE?* One-way server-to-browser streaming over HTTP, with automatic reconnect.
- *Scaling sockets?* Sticky sessions plus a shared adapter so emits reach sockets on other servers.

---

**Track:** Core · **Additional**.

## Mental model

Socket.IO is a **phone with voicemail, conference calls and redial** built in. A plain WebSocket is a **bare phone line**: lighter and universal, but you build the extras yourself. Server-Sent Events are a **radio**: the station talks, you listen.

## A small chat

```js
// chat-server.js
import path from 'node:path';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const app = express();
const server = createServer(app);
const io = new Server(server);
const history = [];   // stand-in for a database collection

app.get('/', (req, res) => res.sendFile(path.join(import.meta.dirname, 'index.html')));   // Node 20.11+

io.on('connection', (socket) => {
  socket.emit('chat:history', history.slice(-20));

  socket.on('chat:message', (text, ack) => {
    if (typeof text !== 'string' || !text.trim() || text.length > 500) {
      return ack?.({ ok: false, error: 'Message must be 1 to 500 characters' });
    }
    const msg = { id: history.length + 1, text: text.trim(), at: new Date().toISOString() };
    history.push(msg);          // save first...
    io.emit('chat:message', msg);   // ...then tell everyone
    ack?.({ ok: true });
  });

  socket.on('typing', () => socket.broadcast.volatile.emit('typing'));   // fine to drop if busy
});

server.listen(3000);
```

```html
<!-- index.html -->
<ul id="messages" aria-live="polite"></ul>
<form id="form"><input id="text" aria-label="Message" autocomplete="off"><button>Send</button></form>
<p id="status" role="status"></p>
<script src="/socket.io/socket.io.js"></script>
<script>
  const socket = io();   // same origin, no URL needed
  const list = document.querySelector('#messages');
  const add = (m) => {
    const li = document.createElement('li');
    li.textContent = m.text;   // textContent, never innerHTML
    list.append(li);
  };
  socket.on('chat:history', (all) => all.forEach(add));
  socket.on('chat:message', add);
  document.querySelector('#form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.querySelector('#text');
    const res = await socket.timeout(3000).emitWithAck('chat:message', input.value).catch(() => ({ ok: false, error: 'No reply' }));
    document.querySelector('#status').textContent = res.ok ? '' : res.error;
    if (res.ok) input.value = '';
  });
</script>
```

`volatile` means "drop this if the client isn't ready": right for typing notices, wrong for messages.

## Socket.IO, plain WebSockets or SSE?

| Need | Socket.IO | Plain WebSocket (`ws`, browser `WebSocket`) | Server-Sent Events |
|---|---|---|---|
| Direction | both ways | both ways | server to browser only |
| Rooms, acks, named events | built in | build yourself | n/a |
| Auto reconnect | built in, with backoff | build yourself | built in (`EventSource`) |
| Works with any WebSocket client (other languages, devices, exchanges' feeds) | no, needs a Socket.IO client | yes | n/a |
| Extra bytes and code | more | least | little |
| Several servers | adapter (Redis etc.) | your own pub/sub | your own pub/sub |

Choose **plain WebSockets** when you connect to a service that speaks raw WebSocket (market data, IoT devices, a game server in another language), when you control both ends and want minimal overhead, or when a standard protocol matters more than features. Choose **SSE** for notifications or live scores where the browser only listens. Choose **Socket.IO** for chat, presence and collaboration in a JavaScript app, where its extras save you weeks.

Tested: a plain WebSocket opened against a Socket.IO server receives Socket.IO's own handshake frame (`0{"sid":...}`), not your events; a Socket.IO client pointed at a plain `ws` server never connects and reports `connect_error` with the message `timeout`.

## Scaling note

Rooms live in one server's memory. With two Node processes behind a load balancer, users on server A don't hear `io.to(room)` from server B. The fix is sticky sessions plus an adapter such as `@socket.io/redis-adapter`. Redis is **not run** in this lesson.

## Common mistakes

- Emitting a message before it is saved.
- No length or rate limit on incoming events.
- Inserting message text with `innerHTML`.
- Picking Socket.IO when the server is a third-party raw WebSocket API.
- Running two server instances and wondering why some users miss messages.

## Interview questions

**1. Why save before emitting?**
If saving fails, nobody sees a message that doesn't exist; reconnecting clients can reload history.

**2. When choose plain WebSockets over Socket.IO?**
Raw-WebSocket peers, non-JS clients, minimal overhead or a standards requirement.

**3. When choose SSE?**
Server-to-browser updates only, like notifications.

**4. What is a volatile emit?**
One that may be dropped if the client can't receive it right now.

**5. How do you scale Socket.IO across servers?**
Sticky sessions and an adapter that shares emits between instances.
