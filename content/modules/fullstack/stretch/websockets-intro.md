# STRETCH: WebSockets introduction

Optional in the 30 days. **WebSockets** keep a connection open so the server can push messages.

## Mental model

HTTP is **sending letters**: you ask, you get a reply. A WebSocket is a **phone call**: the line stays open and either side can speak at any time.

## Browser

```js
const socket = new WebSocket('ws://localhost:8080');
socket.onopen = () => socket.send(JSON.stringify({ type: 'hello' }));
socket.onmessage = (e) => console.log(JSON.parse(e.data));
socket.onclose = () => console.log('closed');
```

## Server with ws

```js
import { WebSocketServer } from 'ws';
const wss = new WebSocketServer({ port: 8080 });
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    for (const client of wss.clients) if (client.readyState === 1) client.send(raw.toString());
  });
});
```

## Real apps

Authenticate the connection, validate every message, reconnect with backoff, and use `wss://` in production. Socket.IO adds rooms and reconnection. Server-Sent Events are simpler when only the server pushes.

## In React

Open the socket in an effect and close it in the cleanup.

## Common mistakes

- Sending before the connection opens.
- Never closing sockets in React cleanup.
- Trusting message contents.
- No reconnect logic.
- Using WebSockets where a normal request is enough.

## Interview questions

**1. How do WebSockets differ from HTTP?**
They keep a persistent two-way connection after an initial HTTP upgrade.

**2. When would you use them?**
Chat, live collaboration, real-time dashboards.

**3. What is Server-Sent Events?**
A one-way stream from server to browser over HTTP.

**4. How handle disconnects?**
Detect close and reconnect with increasing delays.

**5. Why validate messages?**
Clients can send anything.

## Key points

- Persistent two-way channel.
- Wait for open.
- Clean up and reconnect.
- Validate everything.
