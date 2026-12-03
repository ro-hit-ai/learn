# Milestone 3: presence, history and reconnect

## 5-minute revision card

**Key rules**

- Presence derives from live connections.
- One user with two tabs appears once.
- History pages by id cursor.
- Pages are returned oldest first.
- Reconnect asks for messages after the last id.

**3 gotchas**

- Skip-based history that shifts as messages arrive.
- Removing a user when only one of their tabs closed.
- Unbounded catch-up.

**3 interview one-liners**

- *Cursor for history?* The oldest id on the page.
- *Presence for two tabs?* Online while any socket remains.
- *Catch-up limit?* Cap it and fall back to paged history.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Presence is **who is physically in the room**; history is the **minutes book**, read backwards a page at a time; reconnecting is asking "what did I miss since line 214?".

## Checkpoints

1. Presence on join and close.
2. History endpoint with `before`.
3. `since` on join returns `missed`.

## Cursor pagination

```js
const ids = [1, 2, 3, 4, 5];
const page = (before = Infinity, limit = 2) => ids.filter((i) => i < before).slice(-limit);
console.log(page().join(), page(4).join(), page(2).join());   // -> 4,5 2,3 1
```

Fetch `limit + 1` to know whether another page exists.

## Common mistakes

- - Offsets for a growing list.
- - Presence stored in the database and never expired.
- - No heartbeat for dead connections.
- - Sending the whole history on join.
- - Clients rendering duplicates after reconnect.

## Interview questions

**1. Why cursor pagination for chat?**
New messages do not shift pages, and indexed range queries stay fast.

**2. How detect dead connections?**
Heartbeats with a timeout, terminating unresponsive sockets.

**3. How does presence work across servers?**
A shared store with expiring entries refreshed by heartbeats.

**4. How avoid duplicate messages on the client?**
Key by message id and merge.

**5. Reconnect strategy?**
Exponential backoff with jitter, then resume from the last seen id.
