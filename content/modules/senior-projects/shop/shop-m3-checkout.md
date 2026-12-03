# Milestone 3: checkout and payment sandbox

## 5-minute revision card

**Key rules**

- Decrement stock only if enough remains, in one update.
- Undo earlier reservations if a later line fails.
- Look up the idempotency key first, and enforce it with a unique index.
- Orders start as pending.
- Hide the provider behind an interface.

**3 gotchas**

- Checking stock in code, then writing.
- Creating the order before reserving.
- Generating a new idempotency key on each retry.

**3 interview one-liners**

- *Atomic reservation?* updateOne with stock greater than or equal to quantity and an increment.
- *Who creates the key?* The client, once per checkout attempt.
- *Why pending?* Money has not been confirmed yet.

---

**Track:** Senior · **Level:** CORE. This milestone is the one interviewers care about.

## Mental model

**Taking the item off the shelf** while you check you can, in one motion. If any item cannot be taken, everything goes back before anyone sees an order.

## Checkpoints

1. Require `Idempotency-Key`.
2. Return the existing order for a repeated key.
3. Reserve each line conditionally; release on failure.
4. Create the order and a payment from your provider interface.

## The race

```text
bad:  A reads 1   B reads 1   A writes 0   B writes 0   -> two sales
good: update where stock >= 1 -> only one update matches
```

```js
function reserve(shelf, quantity) {
  if (shelf.stock < quantity) return false;
  shelf.stock -= quantity;
  return true;
}
const shelf = { stock: 1 };
console.log(reserve(shelf, 1), reserve(shelf, 1), shelf.stock);   // -> true false 0
```

In the database the check and the decrement must be the **same** operation.

## Provider interface

```text
createPayment({ orderId, amountCents }) -> { id }
fake: random id       real: Stripe test mode (not run here)
```

## Common mistakes

- - Separate read and write for stock.
- - No compensation on partial failure.
- - Calling the provider inside a long transaction.
- - Trusting the client's amount.
- - Ignoring the crash between reserve and order creation.

## Interview questions

**1. What happens if the server crashes after reserving stock?**
Stock stays reserved without an order; use transactions, or record reservations with expiry and a cleanup job.

**2. How do idempotency keys work?**
The server stores the key with the result and returns that result for repeats, protected by a unique constraint.

**3. Two identical requests arrive at the same instant: what then?**
The unique index lets one insert win; the loser should release its reservation and return the winner's order.

**4. Why put the provider behind an interface?**
For tests, local development and changing vendors.

**5. What is a saga?**
A sequence of local steps with compensating actions when a later step fails.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const results = new Map();
function checkout(key) {
  if (results.has(key)) return { status: 200, id: results.get(key) };
  results.set(key, results.size + 1);
  return { status: 201, id: results.get(key) };
}
console.log(checkout('a').status, checkout('a').status);
console.log(checkout('b').id, checkout('a').id);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
201 200
2 1
```

The first use of a key creates; repeats return the stored result.
