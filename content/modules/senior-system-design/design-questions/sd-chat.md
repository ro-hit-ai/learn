# Design: chat (WhatsApp-style)

## 5-minute revision card

**Key rules**

- Persist before acknowledging.
- Order per conversation with a sequence number.
- Clients send a unique id so retries do not duplicate.
- Offline users fetch from the last sequence.
- A directory maps users to connection servers.

**3 gotchas**

- Ordering by client clocks.
- Losing messages between receive and store.
- Fanning out huge groups synchronously.

**3 interview one-liners**

- *Delivery states?* Sent, delivered, read: each an acknowledgement.
- *Why per-conversation sequence?* A total order where users need it.
- *Presence?* Heartbeats with expiry.

---

**Track:** Senior · **Level:** CORE. Compare with the chat project you can build in the previous track.

## Mental model

A **postal service with receipts**: the post office stamps a number, files a copy, delivers when you are home and reports back that you received it.

## Requirements

One-to-one and group messages, delivery and read states, history, offline delivery, presence.

## Estimates

```js
const users = 20_000_000, perUser = 40;
console.log(Math.round((users * perUser) / 86400));   // -> 9259
console.log((users * perUser * 200) / 1e9);   // -> 160
console.log((users * 0.1) / 100_000);   // -> 20
```

About 9,000 messages a second, 160 GB a day, and for 2 million concurrent connections at an assumed 100,000 per server, 20 connection servers.

## Architecture

```text
client <==ws==> connection server --> chat service --> message store
                      ^                    |           (by conversation id)
   user -> server directory                +--> queue --> push notifications
```

## Send path

```text
1 client sends {clientId, conv, text}
2 service dedupes clientId, assigns seq, stores
3 ack "sent" with seq
4 route to recipients' connection servers (or push notification)
5 recipient acks -> "delivered" -> later "read"
```

## Groups

Store once per conversation; deliver per member. For very large groups members pull.

## End-to-end encryption

Servers carry ciphertext; keys stay on devices. It limits server-side search and complicates multi-device.

## Common mistakes

- - One global sequence.
- - No dedupe of client retries.
- - Presence written to disk on every heartbeat.
- - Assuming a connection means delivery.
- - No reconnect backoff.

## Interview questions

**1. How is a message routed to a user?**
A directory records which connection server holds the user's sockets; the chat service publishes to that server.

**2. How guarantee ordering?**
Assign increasing sequence numbers per conversation at one writer or partition.

**3. What if the recipient is offline?**
Keep it stored, send a push notification, deliver on reconnect from their last sequence.

**4. How scale connection servers?**
Horizontally, with reconnection and catch-up when one fails.

**5. How are duplicates avoided?**
Client-generated ids checked on the server, and clients keyed by message id.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const seen = new Map();
let seq = 0;
const accept = (id) => { if (!seen.has(id)) seen.set(id, ++seq); return seen.get(id); };
console.log(accept('x'), accept('y'), accept('x'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 2 1
```

A retried send returns the original sequence number and stores nothing new.
