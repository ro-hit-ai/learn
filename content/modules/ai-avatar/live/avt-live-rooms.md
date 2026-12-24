# Live rooms: a room server that only introduces

## 5-minute revision card

**Key rules**

- People meet in a **room** with a **6-letter code** from an alphabet without I, L, O, 0 and 1, so a code read out loud is not misread.
- The server **only introduces** browsers and passes messages between them (**signalling**). Once they have found each other they talk **directly** with **WebRTC**: the avatar's moves 20 times a second, events (mood, gesture, chat), and the voice. Nothing is stored; a room lives as long as someone is in it.
- The room logic (`Hub`) has **no networking**: each call returns `(id, message)` pairs. The network code only delivers them.
- A group (up to **6**) is a **full mesh**: every browser holds a line to every other one. Six is where a laptop's upload and drawing six bodies still keep up.
- Everything that arrives is **someone else's**: check it before the avatar sees it. And protect the server: capacity, message size (64 KB), rate (40 a second, bursts of 120).

**3 gotchas**

- Sending the avatar's moves through the server when WebRTC works. It adds delay and load; use it only as a fallback.
- Two windows on one computer playing each other's voices: an echo. THREE-DIMENSION marks browsers on the same computer (PR #39).
- Trusting a peer's message to be well-formed. A broken or hostile page can send anything.

**3 interview one-liners**

- *What is signalling in WebRTC?* Exchanging offers, answers and network candidates through some server, so two browsers can connect directly.
- *Why a full mesh for six and not more?* Each sends its stream to every other: n-1 uploads each; beyond a handful you need a media server (SFU).
- *Why keep logic free of I/O?* It can be tested with plain values, and moved to another transport without change.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **party host** at the door. They give you a room number, tell the others you arrived and pass the first notes between you ("here is my phone number"). After that you talk to each other directly; the host does not listen in, and does not keep a guest list once everyone has gone.

## How THREE-DIMENSION does it

PR #30 (23 Dec, `148290b` "two avatars meet over the network: WebSocket room server, WebRTC"), PR #34 (groups up to six), PR #39 (no echo between windows on one computer, background sounds kept out of the microphone), PR #45 (the others see the short feelings in the face too).

```text
backend/app/rooms.py      the Hub; a WebSocket server written on the standard library (asyncio, RFC 6455), on its own port 8001,
                          started with the backend (main.py lifespan) or alone: python -m app.rooms --port 8001
frontend/vite.config.js   '/rooms' -> ws://127.0.0.1:8001
frontend/src/rooms/       signal.js (the WebSocket), peer.js (RTCPeerConnection, data channels 'state' and 'events'),
                          protocol.js (checks every message), remote.js (draws the others' avatars), voice.js, group.js
backend/tests/test_rooms.py, frontend/test/rooms.test.js, tools/render-rooms.mjs   pages in headless Chrome meet and are pictured
```

Why the WebSocket server is hand-written, from the top of `rooms.py`: *uvicorn as installed for this project has no WebSocket support (that needs an extra package, websockets or wsproto). So the room server listens on a port of its own.* The owner's rule is to ask before adding packages; the standard library was enough. In the lab you will take the shorter route, `uvicorn[standard]`.

The protocol, as documented there:

```text
browser -> server  {"type": "create"} | {"type": "join", "room": "K7P2QX"} | {"type": "leave"} | {"type": "ping"}
                   {"type": "relay", "data": ..., "to"?: "p3" | ["p3", "p5"]}
server -> browser  {"type": "joined", "room", "you", "peers": [...]} | {"type": "peer-joined", "id"} | {"type": "peer-left", "id"}
                   {"type": "relay", "from", "data"} | {"type": "left"} | {"type": "pong"} | {"type": "error", "code", "message"}
```

## From the server to a direct line

```text
1. A creates a room, B joins with the code                       through the server
2. A -> relay to B: an SDP offer (what A can send and receive)    through the server
3. B -> relay to A: an SDP answer                                 through the server
4. both relay ICE candidates (addresses where they can be reached) through the server
5. RTCPeerConnection connects: data channels + the voice track    direct, browser to browser
```

On the same network this works without help. Across the internet it often needs a STUN server (to learn your public address) and sometimes a TURN relay; THREE-DIMENSION is built for people on one network and says so.

## Worked example: one join

```python
hub.create("a")          # [("a", joined K7P2QX, peers [])]
hub.join("b", "k7p 2qx") # [("b", joined K7P2QX, peers ["a"]), ("a", peer-joined b)]
hub.relay("b", offer, to="a")   # [("a", relay from b)]
hub.leave("b")           # [("a", peer-left b)]
hub.leave("a")           # []   and the room is gone
```

## Common mistakes

- Room codes with `O` and `0`: people type the wrong one and think the room is broken.
- Keeping rooms after everyone left: a slow memory leak, and old codes that still "work".
- No limit on message size: one large photo frame and the server stalls everyone.
- Showing a peer's chat as HTML. It is text from someone else; set `textContent`.

## Interview questions

**1. Design a small multiplayer room service.**
A hub keyed by room code with members in order; create, join (capacity, errors), leave (notify, delete empty rooms), relay (all or some); a transport that delivers the hub's output; limits on size and rate; nothing stored.

**2. WebSocket or WebRTC for avatar movement?**
WebRTC data channels, unreliable and unordered for the 20-a-second state (an old frame is useless), reliable for events; the WebSocket server only for signalling and as a fallback.

**3. What does a token bucket protect against, and why allow a burst?**
Floods. Normal clients send bursts (the handshake), so a burst allowance avoids refusing them while the average rate is still capped.

**4. How do you test networking code?**
Keep the logic pure and test it with values; test the transport with an in-process client (FastAPI's `TestClient`); run real browsers in CI for the end-to-end path.
