# Design: e-commerce

## 5-minute revision card

**Key rules**

- Catalogue reads are cached; inventory writes are exact.
- Reserve at checkout with expiry.
- Snapshot prices into orders.
- Process after-order work asynchronously.
- Degrade gracefully during spikes.

**3 gotchas**

- Showing cached stock as a promise.
- Reservations that never expire.
- Search index treated as the source of truth.

**3 interview one-liners**

- *Source of truth for stock?* The inventory service's atomic store.
- *Why queue after order?* Email, invoicing and shipping can wait.
- *Waiting room?* Admitting buyers at a rate the system can serve.

---

**Track:** Senior · **Level:** CORE. Builds on the shop project.

## Mental model

A **department store on sale day**: window displays can be seen by thousands, but the stockroom has one clerk per item who counts carefully, and a rope line controls the door.

## Requirements

Browse and search, cart, checkout, pay, track orders; never oversell; survive spikes.

## Estimates

```js
console.log(Math.round((10_000_000 * 20) / 86400), Math.round(200_000 / 86400));   // -> 2315 2
console.log(Math.round(50_000 / 60));   // -> 833
```

Reads about 2,300 a second; orders about 2 a second normally but, say, 50,000 in a launch minute is over 800.

## Architecture

```text
browse: CDN -> catalogue service -> cache -> product db
search: search service <- index updated from catalogue events
buy:    cart -> checkout orchestrator -> inventory (reserve) -> payment -> order
                                      -> queue -> email, shipping, analytics
```

## Inventory

```text
available = stock - reserved
reserve(order, sku, n) if available >= n, expires in 10 min
confirm -> stock -= n, reserved -= n
expire  -> reserved -= n
```

## Hot items

Split stock into several counters, or queue requests per item and serve in order.

## Common mistakes

- - One database for everything under spike load.
- - Synchronous email in checkout.
- - No idempotency on place order.
- - Trusting cart prices.
- - No plan for payment provider limits.

## Interview questions

**1. How do you prevent overselling?**
Atomic conditional reservation in one authoritative store, with expiry and confirmation.

**2. How handle a flash sale?**
Cache pages, admit buyers through a queue, rate limit, isolate the sale items and shed non-essential work.

**3. How keep search current?**
Publish catalogue changes as events and update the index, tolerating short lag.

**4. Cart storage?**
A key-value store per user with expiry; merge on login.

**5. What can fail after payment?**
Order creation or fulfilment; use persisted state and retries or refunds.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let stock = 2, reserved = 0;
const reserve = (n) => (stock - reserved >= n ? ((reserved += n), true) : false);
console.log(reserve(2), reserve(1));
reserved -= 2;
console.log(reserve(1));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false
true
```

Reserved units are unavailable until released, even though stock has not changed.
