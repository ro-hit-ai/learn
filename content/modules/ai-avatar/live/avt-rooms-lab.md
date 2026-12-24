# Lab: a room server in FastAPI, and two tabs that meet

## 5-minute revision card

**Key rules**

- FastAPI serves WebSockets with `@app.websocket("/rooms")`; `await ws.accept()`, then loop on `receive_text()`. It needs a WebSocket implementation: `uvicorn[standard]`.
- Give each connection an **id**, keep `id -> websocket`, pass every message to `hub.handle(id, msg)`, and **deliver** the returned pairs.
- **Clean up in `finally`**: remove the socket and deliver `hub.leave(id)`, also when the connection just died.
- Refuse what is too large or not JSON with an **error message**; never let one bad message end the loop.
- `TestClient(app).websocket_connect("/rooms")` tests it in-process, without a real server.

**3 gotchas**

- Sending to a socket that closed a moment ago raises. Catch it and carry on.
- Doing the room logic inside the WebSocket handler. Keep it in the Hub; the handler only moves messages.
- Showing peers' text with `innerHTML`. Use `textContent`.

**3 interview one-liners**

- *How do you serve WebSockets in FastAPI?* A websocket route, accept, receive and send in a loop, handle `WebSocketDisconnect`.
- *How do you test them?* `TestClient.websocket_connect` gives an in-process connection you can `send_json` and `receive_json` on.
- *Where does cleanup go?* `finally`, because disconnects arrive as exceptions or never at all.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **telephone exchange operator**. The switchboard (the Hub) knows who is in which conference. The operator (the WebSocket handler) only plugs cables: a call comes in, they ask the switchboard who should hear it, and connect those lines. When a line goes dead, they tell the others.

## How THREE-DIMENSION does it

THREE-DIMENSION's server is the same shape with more care: it implements the WebSocket handshake and frames itself on asyncio (the reason is in the previous lesson), checks the page's origin, limits message size and rate, queues at most 256 messages for a slow browser, drops connections silent for 75 s, and answers `GET /rooms/info` with the addresses where others on the network can join. Its tests (`backend/tests/test_rooms.py`, 398 lines) drive real sockets, and a GitHub workflow opens pages in headless Chrome that meet and are pictured.

## Stage 1: `hub.py`

Your Hub from the last lesson, with the dispatcher added:

```python
"""Rooms and who is in them. No networking: every call returns the (id, message) pairs to send. Your Hub from the lesson."""
import re
import secrets

CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no I, L, O, 0, 1
CODE_LEN = 6
CAPACITY = 6


def normalize_code(text):
    return re.sub(r"[\s-]", "", str(text or "")).upper()


def error(code, message):
    return {"type": "error", "code": code, "message": message}


class Hub:
    def __init__(self, capacity=CAPACITY, new_code=None):
        self.capacity = capacity
        self.new_code = new_code or (lambda: "".join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_LEN)))
        self.rooms = {}  # code -> [ids]
        self.where = {}  # id -> code

    def create(self, cid):
        out = self.leave(cid)
        code = self.new_code()
        while code in self.rooms:
            code = self.new_code()
        self.rooms[code] = [cid]
        self.where[cid] = code
        return out + [(cid, {"type": "joined", "room": code, "you": cid, "peers": []})]

    def join(self, cid, room):
        code = normalize_code(room)
        if not re.fullmatch(f"[{CODE_ALPHABET}]{{{CODE_LEN}}}", code):
            return [(cid, error("bad_code", "A room code is 6 letters and digits, like K7P2QX."))]
        members = self.rooms.get(code)
        if members is None:
            return [(cid, error("no_room", f"There is no room {code}."))]
        if cid in members:
            return [(cid, {"type": "joined", "room": code, "you": cid, "peers": [p for p in members if p != cid]})]
        if len(members) >= self.capacity:
            return [(cid, error("room_full", f"Room {code} already has {self.capacity} people in it."))]
        out = self.leave(cid)
        peers = list(members)
        members.append(cid)
        self.where[cid] = code
        return out + [(cid, {"type": "joined", "room": code, "you": cid, "peers": peers})] + [(p, {"type": "peer-joined", "id": cid}) for p in peers]

    def leave(self, cid):
        code = self.where.pop(cid, None)
        if code is None:
            return []
        members = self.rooms[code]
        members.remove(cid)
        if not members:
            del self.rooms[code]
        return [(p, {"type": "peer-left", "id": cid}) for p in members]

    def relay(self, cid, data, to=None):
        code = self.where.get(cid)
        if code is None:
            return [(cid, error("not_in_room", "Join a room first."))]
        if isinstance(to, str):
            to = [to]
        return [(p, {"type": "relay", "from": cid, "data": data}) for p in self.rooms[code] if p != cid and (to is None or p in to)]

    def handle(self, cid, msg):
        kind = msg.get("type") if isinstance(msg, dict) else None
        if kind == "create":
            return self.create(cid)
        if kind == "join":
            return self.join(cid, msg.get("room"))
        if kind == "leave":
            return self.leave(cid) + [(cid, {"type": "left"})]
        if kind == "relay":
            return self.relay(cid, msg.get("data"), msg.get("to"))
        if kind == "ping":
            return [(cid, {"type": "pong"})]
        return [(cid, error("bad_message", "Unknown message."))]
```

## Stage 2: `server.py`

```python
"""A room server: browsers meet in a room and pass messages through here. Run: uvicorn server:app --port 8001"""
import json
import uuid
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse

from hub import Hub

app = FastAPI(title="rooms-lab")
hub = Hub()
sockets: dict[str, WebSocket] = {}  # id -> its connection
MAX_MESSAGE = 64 * 1024  # bytes: a message larger than this is refused


async def deliver(pairs):
    for cid, msg in pairs:
        ws = sockets.get(cid)
        if ws is not None:
            try:
                await ws.send_json(msg)
            except RuntimeError:  # it closed in the meantime
                pass


@app.get("/")
def page():
    return HTMLResponse((Path(__file__).parent / "index.html").read_text())


@app.websocket("/rooms")
async def rooms(ws: WebSocket):
    await ws.accept()
    cid = uuid.uuid4().hex[:8]
    sockets[cid] = ws
    try:
        while True:
            text = await ws.receive_text()
            if len(text.encode()) > MAX_MESSAGE:
                await ws.send_json({"type": "error", "code": "too_large", "message": "That message is too large."})
                continue
            try:
                msg = json.loads(text)
            except ValueError:
                msg = None
            await deliver(hub.handle(cid, msg))
    except WebSocketDisconnect:
        pass
    finally:
        sockets.pop(cid, None)
        await deliver(hub.leave(cid))
```

## Stage 3: `index.html`

```html
<!doctype html>
<meta charset="utf-8">
<title>rooms-lab</title>
<style>body { font: 16px system-ui; max-width: 40rem; margin: 2rem auto; } #log { white-space: pre-wrap; background: #f4f4f4; padding: 1rem; }</style>
<h1>Rooms lab</h1>
<p><button id="create">Start a room</button> or <input id="code" placeholder="K7P 2QX" size="8"> <button id="join">Join</button></p>
<p><input id="text" placeholder="Say something" size="30"> <button id="send">Send to the room</button></p>
<div id="log"></div>
<script>
  const log = (line) => { document.querySelector('#log').textContent += line + '\n'; };
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/rooms`);
  const send = (msg) => ws.send(JSON.stringify(msg));
  ws.onopen = () => log('connected');
  ws.onclose = () => log('disconnected');
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'joined') log(`in room ${m.room} as ${m.you}; already here: ${m.peers.join(', ') || 'nobody'}`);
    else if (m.type === 'peer-joined') log(`${m.id} came in`);
    else if (m.type === 'peer-left') log(`${m.id} left`);
    else if (m.type === 'relay') log(`${m.from}: ${String(m.data?.text ?? '').slice(0, 500)}`); // someone else's words: shown as text, never as HTML
    else if (m.type === 'error') log(`! ${m.message}`);
  };
  document.querySelector('#create').onclick = () => send({ type: 'create' });
  document.querySelector('#join').onclick = () => send({ type: 'join', room: document.querySelector('#code').value });
  document.querySelector('#send').onclick = () => send({ type: 'relay', data: { text: document.querySelector('#text').value } });
</script>
```

The page was checked by serving it, not opened in a real browser while this lesson was written. If something does not work in your browser, the console (F12) will say what.

## Stage 4: `test_rooms.py`

```python
from fastapi.testclient import TestClient

import server
from hub import Hub

codes = iter(["K7P2QX", "ABC234"])
server.hub = Hub(capacity=2, new_code=lambda: next(codes))
client = TestClient(server.app)


def test_two_people_meet_and_talk():
    with client.websocket_connect("/rooms") as a, client.websocket_connect("/rooms") as b:
        a.send_json({"type": "create"})
        joined = a.receive_json()
        assert joined["type"] == "joined" and joined["room"] == "K7P2QX" and joined["peers"] == []
        b.send_json({"type": "join", "room": "k7p 2qx"})  # typed by hand: any case, spaces
        b_joined = b.receive_json()
        assert b_joined["peers"] == [joined["you"]]
        assert a.receive_json() == {"type": "peer-joined", "id": b_joined["you"]}
        b.send_json({"type": "relay", "data": {"text": "hello"}})
        assert a.receive_json() == {"type": "relay", "from": b_joined["you"], "data": {"text": "hello"}}


def test_a_full_room_says_so():
    with client.websocket_connect("/rooms") as a, client.websocket_connect("/rooms") as b, client.websocket_connect("/rooms") as c:
        a.send_json({"type": "create"})
        room = a.receive_json()["room"]
        b.send_json({"type": "join", "room": room})
        b.receive_json(), a.receive_json()
        c.send_json({"type": "join", "room": room})
        assert c.receive_json()["code"] == "room_full"


def test_leaving_is_told_to_the_others():
    with client.websocket_connect("/rooms") as a:
        server.hub.new_code = lambda: "QWE234"
        a.send_json({"type": "create"})
        a.receive_json()
        with client.websocket_connect("/rooms") as b:
            b.send_json({"type": "join", "room": "QWE234"})
            b_id = b.receive_json()["you"]
            a.receive_json()
        assert a.receive_json() == {"type": "peer-left", "id": b_id}


def test_rubbish_gets_an_error_not_a_crash():
    with client.websocket_connect("/rooms") as a:
        a.send_text("not json")
        assert a.receive_json()["code"] == "bad_message"
        a.send_text("x" * (70 * 1024))
        assert a.receive_json()["code"] == "too_large"
        a.send_json({"type": "ping"})
        assert a.receive_json() == {"type": "pong"}
```

The tests replace `server.hub` with a Hub whose codes are known, so the assertions can name them.

## What comes next in the real app

After two pages meet, THREE-DIMENSION's `peer.js` uses `relay` for the WebRTC handshake:

```js
// illustration of the idea; the real code is in frontend/src/rooms/peer.js
const pc = new RTCPeerConnection();
const state = pc.createDataChannel('state', { ordered: false, maxRetransmits: 0 }); // 20 a second, old frames are useless
pc.onicecandidate = (e) => e.candidate && send({ type: 'relay', to: peerId, data: { ice: e.candidate } });
await pc.setLocalDescription(await pc.createOffer());
send({ type: 'relay', to: peerId, data: { sdp: pc.localDescription } });
// the other side: setRemoteDescription(offer), createAnswer, send it back; both add the ICE candidates they get
```

## Common mistakes

- Forgetting `await` on `send_json`: messages are never sent.
- A global `sockets` dict that keeps dead entries because cleanup was not in `finally`.
- Trusting `msg["type"]` exists. `handle` checks `isinstance(msg, dict)` and answers rubbish with an error.

## Interview questions

**1. What happens to an open WebSocket when the laptop sleeps?**
Often nothing for a while: no close frame is sent. Pings and an idle timeout are how a server finds out.

**2. Why `uvicorn[standard]` and not plain `uvicorn`?**
Plain uvicorn has no WebSocket protocol implementation; `[standard]` adds `websockets` (and faster parts).

**3. How would you run this with several server processes?**
Rooms live in memory in one process, so either route everyone of a room to the same process, or move the hub's state to a shared store and pass messages between processes (for example Redis pub/sub).
