# Brief: real-time chat

## 5-minute revision card

**Key rules**

- Authenticate the connection with a short-lived, single-use ticket.
- Authorise every join and message.
- The server stamps identity and time.
- Persist before broadcasting.
- Clients must expect to reconnect.

**3 gotchas**

- Trusting a user name sent in a message.
- A long-lived token in the socket URL.
- No limit on message size or rate.

**3 interview one-liners**

- *Why a ticket?* A short-lived single-use value is safer in a URL than a session token.
- *How catch up after reconnect?* Ask for messages after the last id seen.
- *HTTP or socket for history?* HTTP, with pagination.

---

**Track:** Senior · **Level:** CORE. **You type all of the code.**

## Mental model

A **moderated radio net**: you get a one-time pass to join the frequency, the operator checks which channels you may use, writes everything in the log, then relays it.

## Requirements

Rooms; membership; live messages; presence; paged history; catch-up after reconnect; limits.

## Data model

```text
Room    { name, members:[userId] }
Message { roomId (indexed), userName, text, createdAt }
```

## HTTP contract

```text
POST /api/rooms {name} 201 {room}     GET /api/rooms {items:[{id,name,joined}]}
POST /api/rooms/:id/join              GET /api/rooms/:id/messages?limit&before {items, nextBefore}
POST /api/ws-ticket {ticket}
```

## Socket protocol (`/ws?ticket=...`)

```text
client: {type:'join', roomId, since?}   {type:'message', roomId, text}   {type:'ping'}
server: {type:'joined', roomId, online:[names], missed:[message]}
        {type:'message', message}   {type:'presence', roomId, online}
        {type:'pong'}   {type:'error', code: forbidden|invalid|rate_limited}
limits: text 1..500, 5 messages per second, frame 4 KB
```

## Do this yourself first

Draw the sequence from login to a message appearing in a second browser.

## Common errors

| Symptom | Cause |
|---|---|
| `bad request` on upgrade | wrong path or server not attached |
| messages duplicated | joining twice adds the socket twice |
| presence never shrinks | no cleanup on close |
| crash on bad input | JSON.parse without try |
| missed messages out of order | async handlers overlapping per socket |

## Common mistakes

- - Authorising only at connect time.
- - Broadcasting before saving.
- - Keeping presence only on the client.
- - Unbounded history responses.
- - No heartbeat.

## Interview questions

**1. How do you authenticate WebSockets?**
With the session cookie checked at upgrade, or a short-lived single-use ticket obtained over authenticated HTTP.

**2. How do you scale beyond one server?**
A shared message bus such as Redis pub/sub or streams, shared presence, and sticky or stateless connections.

**3. How guarantee no lost messages?**
Persist with ordered ids and let clients request everything after the last one seen; acknowledge sends.

**4. What is backpressure here?**
A slow client's send buffer growing; monitor it and drop or disconnect.

**5. Alternatives to WebSockets?**
Server-sent events with HTTP posts, or polling.
