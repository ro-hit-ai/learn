# Design: payment system

## 5-minute revision card

**Key rules**

- Money in integers with a currency.
- Double entry: every transaction sums to zero.
- Never delete or edit ledger entries.
- Idempotency on every external call.
- Reconcile with the provider.

**3 gotchas**

- Treating a timeout as failure and charging again.
- Storing card numbers yourself.
- Balances updated without a ledger entry.

**3 interview one-liners**

- *Double entry?* Each movement debits one account and credits another.
- *Reconciliation?* Comparing your records with the provider's and the bank's.
- *PCI scope?* Keep it small by letting the provider handle card data.

---

**Track:** Senior · **Level:** CORE.

## Mental model

An **accountant's bound ledger**: ink only. A mistake is fixed by a new, opposite entry, and every page balances.

## Requirements

Charge, refund, record balances, pay out; correct above all; auditable.

## Estimates

```js
console.log(Math.round(1_000_000 / 86400));   // -> 12
```

A million payments a day is only about 12 a second: **correctness**, not scale, is the hard part.

## Ledger

```text
txn 91: customer_cash   -1000
        merchant_payable +970
        fee_revenue      + 30
        ----------------------
        total              0
```

## Architecture

```text
client -> payment API (idempotency) -> payment state store + ledger (transactional)
               |  token, never card data
               v
          provider -> webhooks -> verify, dedupe -> state transition
nightly: provider report <-> ledger  -> mismatches queue
```

## States

```text
created -> processing -> succeeded -> refunded
                \-> failed
unknown (timeout) -> resolve by asking the provider
```

## Common mistakes

- - Floating point money.
- - No unique key on provider references.
- - Marking success from the browser.
- - No reconciliation.
- - Mixing currencies in one sum.

## Interview questions

**1. A call to the provider times out. What now?**
Treat the outcome as unknown; query by idempotency key or reference, or retry with the same key, never a new one.

**2. Why a ledger rather than a balance column?**
It gives history, auditability and a way to prove and rebuild balances.

**3. How handle webhooks?**
Verify signatures, dedupe, apply only valid transitions and reconcile for missed ones.

**4. Which consistency do you need?**
Strong transactions for ledger writes; other views may lag.

**5. How reduce PCI burden?**
Use provider-hosted fields or tokens so card data never reaches your servers.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const entries = [-1000, 970, 30];
console.log(entries.reduce((a, b) => a + b, 0));
console.log(Math.round(1000 * 0.029) + 1);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0
30
```

A balanced transaction sums to zero; the example fee is 29 plus 1 cents.
