# Rooms and acknowledgements

## 5-minute revision card

**Key rules**

- A **room** is a named group of sockets on the server: `socket.join('react')`.
- `io.to(room).emit` reaches everyone in the room; `socket.to(room).emit` everyone in it except the sender.
- Each socket starts in a room named after its own `socket.id`, which is how you message one user.
- An **acknowledgement** is a reply to one emit: the client passes a callback, the server calls it.
- `await socket.timeout(ms).emitWithAck(...)` gives you a promise that rejects if no reply comes in time.

**3 gotchas**

- Rooms exist only on the server; the client can't list or join them by itself.
- Trusting the client's claim that it is in a room: check `socket.rooms.has(room)` on the server.
- Without a timeout, an ack that never comes leaves your code waiting forever.

**3 interview one-liners**

- *Room vs namespace?* Rooms group sockets inside one connection's namespace; a namespace is a separate channel (`/admin`) with its own handlers.
- *Ack?* Request-response on top of events.
- *Private message?* `io.to(otherSocketId).emit(...)`, because each socket is in its own room.

---

**Track:** Core · **Additional**.

## Mental model

The server is a **building with chat rooms**. Sockets walk into rooms (`join`) and out again (`leave`); announcements can go to the whole building, to one room, or to one room except the speaker. An acknowledgement is a **"got it" slip** the receiver signs and sends back.

## Rooms

```js
io.on('connection', (socket) => {
  socket.on('room:join', (room, ack) => {
    socket.join(room);
    socket.to(room).emit('room:notice', `${socket.id} joined ${room}`);   // others in the room
    ack({ ok: true, room, size: io.sockets.adapter.rooms.get(room)?.size });
  });

  socket.on('room:message', ({ room, text }) => {
    if (!socket.rooms.has(room)) return;          // only members may post
    io.to(room).emit('room:message', { room, text });
  });

  socket.on('room:leave', (room) => socket.leave(room));
});
```

Sockets leave all their rooms automatically when they disconnect.

| Server code | Who receives it |
|---|---|
| `io.to('react').emit(...)` | everyone in `react` |
| `socket.to('react').emit(...)` | everyone in `react` except this socket |
| `io.to(['react', 'node']).emit(...)` | everyone in either room, once each |
| `io.to(socketId).emit(...)` | one particular socket |

## Acknowledgements

The client adds a callback as the **last** argument; the server receives it as a function and calls it with the reply:

```js
// client: callback style
socket.emit('room:join', 'react', (res) => console.log(res));   // { ok: true, room: 'react', size: 2 }

// client: promise style
const res = await socket.emitWithAck('room:join', 'react');
```

Always add a timeout for anything the user is waiting on:

```js
try {
  const res = await socket.timeout(2000).emitWithAck('room:join', 'react');
} catch (err) {
  console.log(err.message);   // "operation has timed out"
}

// callback style with a timeout: the first argument is the error
socket.timeout(2000).emit('room:join', 'react', (err, res) => { /* ... */ });
```

## Worked example: three clients, one room

A and B join `react`; C does not. Then C tries to post to `react`, and A posts properly.

```text
A ack: {"ok":true,"room":"react","size":1}
A notice: someone joined react          <- B joined; A is told, B is not
B ack: {"ok":true,"room":"react","size":2}
A message: hi react
B message: hi react                     <- C's message was dropped: not a member
timeout error: operation has timed out  <- an event the server never acknowledges
```

## Common mistakes

- Letting the client say which room it is in without checking `socket.rooms`.
- Forgetting the ack callback on the server, so the client waits until its timeout.
- Calling the ack twice (only the first reply counts).
- Using rooms for permissions without checking who may join.

## Interview questions

**1. What is a room?**
A server-side group of sockets you can emit to together.

**2. How do you message one user?**
Emit to their socket id, which is a room containing only that socket (or to a room named after their user id that all their tabs join).

**3. What is an acknowledgement?**
A callback the receiver calls to reply to one particular emit.

**4. Why add a timeout?**
The other side may never answer; the timeout turns that into an error you can handle.

**5. socket.to(room) vs io.to(room)?**
The first excludes the sender.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
io.on('connection', (socket) => {
  console.log([...socket.rooms].map((r) => (r === socket.id ? 'own id' : r)));
  socket.join('react');
  socket.join('react');
  console.log([...socket.rooms].map((r) => (r === socket.id ? 'own id' : r)));
  socket.leave('react');
  console.log(socket.rooms.size);
});
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
[ 'own id' ]
[ 'own id', 'react' ]
1
```

Every socket starts in a room named after its own id. `socket.rooms` is a Set, so joining twice changes nothing, and one `leave` removes the room.
