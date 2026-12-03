# Milestone 4: limits, health and scaling

## 5-minute revision card

**Key rules**

- Limit messages per second per sender.
- Cap frame size.
- Reply to pings.
- Hide fan-out behind a bus interface.
- Close cleanly on shutdown.

**3 gotchas**

- Counting rejected messages in the limit.
- Storing messages that were refused.
- Assuming one server for ever.

**3 interview one-liners**

- *Sliding window limit?* Keep recent timestamps and drop old ones.
- *Close code for too big?* 1009.
- *Multi-server fan-out?* Publish to a shared bus that every server subscribes to.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **doorman with a clicker** limits how fast anyone talks, and a **loudspeaker system** carries messages between buildings once there is more than one.

## Checkpoints

1. ping and pong.
2. 5 messages per second.
3. 4 KB frames.
4. A `MessageBus` interface with an in-memory version; a Redis version as stretch (**not run** here: Redis is not installed).

## Sliding window

```js
function limiter(max, windowMs) {
  let stamps = [];
  return (now) => {
    stamps = stamps.filter((t) => now - t < windowMs);
    if (stamps.length >= max) return false;
    stamps.push(now);
    return true;
  };
}
const allow = limiter(2, 100);
console.log([0, 10, 20, 105, 115].map(allow).join());   // -> true,true,false,true,true
```

## Fan-out

```text
server A --publish--> bus --deliver--> server A, server B --> their sockets
```

## Common mistakes

- - Global limit shared by all users.
- - Limits only on the client.
- - No maximum payload.
- - Forgetting to unsubscribe rooms.
- - Ignoring shutdown.

## Interview questions

**1. Which rate limiting algorithm and why?**
Sliding window for accuracy, token bucket to allow bursts with a steady rate.

**2. How do you scale WebSocket servers?**
Many instances behind a load balancer, a pub/sub backbone, shared presence, and reconnection with catch-up.

**3. Does Redis pub/sub guarantee delivery?**
No; combine with persistence and catch-up, or use streams.

**4. How drain a server for deploy?**
Stop accepting, notify clients to reconnect elsewhere, close with a going-away code.

**5. Sticky sessions needed?**
Not for an established WebSocket; tickets must be redeemable by whichever server receives the upgrade.
