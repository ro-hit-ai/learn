# WebSockets and Server-Sent Events

## 5-minute revision card

**Key rules**

- Use SSE for server to client only.
- Use WebSockets for two-way, frequent traffic.
- Authenticate at connection time.
- Send heartbeats and handle reconnects.
- Plan fan-out across instances.

**3 gotchas**

- Proxies may buffer or time out idle streams.
- A slow client makes the server buffer grow.
- Cross-site pages can open WebSockets: check the origin.

**3 interview one-liners**

- *SSE reconnect?* Automatic, with Last-Event-ID.
- *WebSocket start?* An HTTP request upgraded to a persistent connection.
- *Scale-out?* A pub/sub backbone between instances.

---

**Track:** Senior · **Level:** CORE.

## Mental model

SSE is a **radio broadcast** you can re-tune; a WebSocket is a **phone call** where both can speak.

## Choose

```text
polling     simple, wasteful
SSE         HTTP stream, text, auto reconnect, one way
WebSocket   full duplex, binary or text, you manage reconnects
```

## SSE wire format

```js
const frame = (id, event, data) => `id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
console.log(JSON.stringify(frame(1, 'note', { a: 1 })));
// output:
//   "id: 1\nevent: note\ndata: {\"a\":1}\n\n"
```

## A WebSocket echo with ws

```js
import { WebSocketServer, WebSocket } from 'ws';
const server = new WebSocketServer({ port: 0 });
server.on('connection', (socket) => socket.on('message', (m) => socket.send(`echo ${m}`)));
server.on('listening', () => {
  const client = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  client.on('open', () => client.send('hi'));
  client.on('message', (m) => { console.log(String(m)); client.close(); server.close(); });
});
// output:
//   echo hi
```

## Many instances

```text
client A -- instance 1 --\
                           pub/sub (for example Redis)
client B -- instance 2 --/
```

## Common mistakes

- - No heartbeat.
- - Reconnect storms without backoff.
- - Authenticating once and never again.
- - No message size limit.
- - Assuming delivery without acknowledgement.

## Interview questions

**1. SSE or WebSocket?**
SSE for one-way updates over plain HTTP; WebSocket for interactive two-way communication.

**2. How recover missed messages?**
Give events ids, keep a buffer or log and replay from the last seen id.

**3. How scale WebSockets?**
Many instances, sticky or stateless routing and a message backbone.

**4. How authenticate?**
Cookies or a short-lived token during the handshake, plus origin checks.

**5. What is backpressure here?**
Watching buffered amounts and dropping or disconnecting slow consumers.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const text = 'data: a\ndata: b\n\ndata: c\n\n';
const events = text.split('\n\n').filter(Boolean).map((block) => block.split('\n').map((l) => l.slice(6)).join('+'));
console.log(events.join(' | '));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
a+b | c
```

Several `data:` lines belong to one event; a blank line ends it.
