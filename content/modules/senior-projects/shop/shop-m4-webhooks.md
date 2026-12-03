# Milestone 4: webhooks and client

## 5-minute revision card

**Key rules**

- Verify the signature over the raw body.
- Compare with a timing-safe function.
- Deduplicate by event id.
- Transition only from pending.
- Respond 200 quickly once accepted.

**3 gotchas**

- Parsing JSON before verifying.
- Comparing signatures with `===`.
- Releasing stock for every repeat of a failure.

**3 interview one-liners**

- *Why raw body?* Any reformatting changes the hash.
- *Why timing safe?* To avoid leaking information through comparison time.
- *Duplicate events?* Normal; design for at-least-once delivery.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A webhook is a **sealed letter from the bank**. Check the seal, check you have not filed this letter already, and only then update the ledger.

## Checkpoints

1. Raw body route and signature check.
2. Event dedupe.
3. paid: update order, clear cart. failed: release stock.
4. Client: browse, cart, checkout, order status.

## Signature

```javascript
import crypto from 'node:crypto';
const sign = (body, secret) => crypto.createHmac('sha256', secret).update(body).digest('hex');
console.log(sign('{"a":1}', 's') === sign('{"a":1}', 's'));    // -> true
console.log(sign('{"a":1}', 's') === sign('{ "a": 1 }', 's')); // -> false
```

## Raw body

Register `express.raw` for the webhook path **before** `express.json`.

## Real provider

Stripe test mode and its CLI forwarder follow the same shape (**not run** here).

## Common mistakes

- - No signature check in development "for now".
- - Slow work before responding.
- - Assuming ordering of events.
- - Updating without checking current state.
- - Showing "paid" from the client redirect.

## Interview questions

**1. How do you secure a webhook?**
HTTPS, signature verification on the raw body, timestamp tolerance against replay, and idempotent processing.

**2. What delivery guarantee do webhooks give?**
Usually at least once, possibly out of order.

**3. How handle slow processing?**
Persist the event, acknowledge, and process from a queue.

**4. How would you test webhooks locally?**
Sign payloads in tests, or use the provider's CLI forwarding.

**5. What is a replay attack?**
Resending a captured valid request; limit by timestamp and dedupe ids.
