# Brief: shop with cart and payments sandbox

## 5-minute revision card

**Key rules**

- Money is an integer number of cents.
- The server computes every price and total.
- Reserve stock with a conditional atomic update.
- Checkout is idempotent.
- The webhook, not the browser, says whether payment happened.

**3 gotchas**

- Floating point prices.
- Read-then-write stock checks that oversell.
- Trusting an unsigned webhook.

**3 interview one-liners**

- *Why cents?* Integers avoid floating point rounding errors.
- *How avoid double orders?* An idempotency key with a unique index.
- *Why verify signatures?* Anyone can call a public webhook URL.

---

**Track:** Senior · **Level:** CORE. **You type all of the code.**

## Mental model

A shop is a **warehouse with a cashier**. The shelf count must never lie, the cashier never accepts a price written by the customer, and the bank's signed letter is the only proof of payment.

## Requirements

- Admin (the email in `ADMIN_EMAIL`) creates products. Anyone browses and searches.
- Logged-in users keep a cart and check out.
- A **fake payment provider**: checkout returns a payment id; payment results arrive as signed webhooks.
- Stretch: replace the fake with Stripe test mode (**not run** here; needs an outside account).

## Data model

```text
Product { name, priceCents:int, stock:int }
Cart    { userId (unique), items:[{productId, quantity}] }
Order   { userId, key, status: pending|paid|failed, totalCents, items:[snapshot], paymentId }
        unique (userId, key)
Event   { eventId (unique) }
```

## API contract

```text
POST /api/products (admin)      201 {product} | 400 | 401 | 403
GET  /api/products?q&page&limit {items,total,page,pages}
GET  /api/products/:id          {product} | 404
GET  /api/cart                  {items:[{productId,name,priceCents,quantity,lineCents}], totalCents}
PUT  /api/cart/items            {productId, quantity}  0 removes | 400 | 404 | 409
POST /api/checkout  (Idempotency-Key)  201 {order, payment:{id,amountCents}}; repeat 200
GET  /api/orders/:id            {order:{id,status,totalCents,items}} | 404
POST /api/webhooks/payments     {id,type,paymentId} + x-signature (HMAC-SHA256 hex of the raw body)
      type: payment.succeeded | payment.failed
```

Auth is the same contract as Project 1.

## Folder structure

```text
shop/server/src/{models,routes,services/{cart,checkout,payments},middleware}
shop/client/src/{pages,components,api.js}
```

## Do this yourself first

Draw the order state machine. Write down what happens if the browser closes right after paying.

## Common errors

| Symptom | Cause |
|---|---|
| signature never matches | body parsed to JSON before hashing; use the raw bytes |
| negative stock | check and decrement done separately |
| duplicate orders | no unique index on the key |
| cart total wrong after price change | totals stored instead of computed |
| webhook applied twice | no event id dedupe |

## Common mistakes

- - Accepting prices from the client.
- - Marking orders paid from a redirect page.
- - No order item snapshot.
- - Releasing stock twice.
- - Secrets in the repository.

## Interview questions

**1. How do you prevent overselling?**
Decrement with a filter requiring enough stock, in one atomic update, and roll back earlier reservations if any line fails.

**2. Why snapshot item prices in an order?**
Orders are historical records; later price changes must not alter them.

**3. How do you handle duplicate webhooks?**
Store processed event ids with a unique index and make state transitions conditional on the current state.

**4. What if the webhook never arrives?**
Reconcile by polling the provider and expire old pending orders, releasing stock.

**5. Transactions or conditional updates?**
Conditional updates suffice for single documents; multi-document invariants benefit from transactions, which need a replica set.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
console.log(0.1 + 0.2 === 0.3);
console.log(10 + 20 === 30);
console.log((19.99 * 100));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
false
true
1998.9999999999998
```

Binary floating point cannot represent most decimal fractions exactly. Keep money in integer cents.
