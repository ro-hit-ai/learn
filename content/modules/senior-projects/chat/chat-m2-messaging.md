# Milestone 2: WebSocket messaging

## 5-minute revision card

**Key rules**

- Delete the ticket when it is used.
- Parse defensively.
- Check membership on join; check joined on send.
- Process one socket's messages in order.
- Send only to open sockets.

**3 gotchas**

- An unhandled socket error crashing the process.
- Messages arriving before the user record loads.
- Echoing client-supplied names.

**3 interview one-liners**

- *How keep order per connection?* Chain handlers on a per-socket promise.
- *Invalid JSON?* Reply with an error; keep the socket.
- *Who sets userName?* The server.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Each connection is a **queue at one counter**: serve requests in order, never trust the name on the slip, and keep serving after a bad one.

## Checkpoints

1. Server attached at `/ws` with a frame limit.
2. Ticket redeem or close.
3. join and message with authorisation.
4. Broadcast the stored message.

## Ordering with async handlers

```js
let chain = Promise.resolve();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const handle = (name, ms) => { chain = chain.then(async () => { await wait(ms); console.log(name); }); };
handle('first', 15);
handle('second', 1);
// output:
//   first
//   second
```

## Common mistakes

- - Attaching `message` listeners after an await and losing early frames.
- - No `error` listener.
- - Broadcasting to all rooms.
- - Trusting roomId without membership.
- - Throwing inside handlers without catching.

## Interview questions

**1. Why can early messages be lost?**
Events fire before a listener registered after an await exists; attach listeners synchronously and queue the work.

**2. How do you broadcast efficiently?**
Keep a map of room to sockets and serialise the payload once.

**3. How handle slow consumers?**
Check bufferedAmount and drop or disconnect.

**4. Where validate payloads?**
At the start of each handler against a schema.

**5. How would you acknowledge sends?**
Include a client message id and reply with it once stored.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const tickets = new Map([['t1', 'asha']]);
const redeem = (t) => { const u = tickets.get(t); tickets.delete(t); return u ?? 'closed'; };
console.log(redeem('t1'));
console.log(redeem('t1'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
asha
closed
```

Deleting on first use makes a stolen or replayed ticket worthless.
