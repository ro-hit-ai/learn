# Design: ticket booking

## 5-minute revision card

**Key rules**

- A seat has one owner: enforce it in the database.
- Hold with an expiry before payment.
- Hold several seats all or nothing.
- The shown map may be stale; the claim decides.
- Queue demand for popular events.

**3 gotchas**

- Check then insert without a unique constraint.
- Holding a database lock while the user types card details.
- Partial group bookings.

**3 interview one-liners**

- *Optimistic or pessimistic?* Check on write versus lock first.
- *Hold expiry?* Returns abandoned seats.
- *Unique key?* (event, seat).

---

**Track:** Senior · **Level:** CORE.

## Mental model

A theatre box office with **"reserved" cards**: a card goes on a seat for ten minutes. Two cards cannot sit on one seat, and an unattended card is removed.

## Requirements

View availability, select seats, hold, pay, issue ticket; never double sell.

## Estimates

```js
const seats = 60_000, fans = 600_000;
console.log(fans / seats);   // -> 10
```

Ten people per seat: most will be disappointed, and contention is the design problem.

## Seat states

```text
free --hold--> held(user, until) --pay--> sold
  ^                 |
  +----expiry-------+
```

## Claim

```text
update seat set held_by=U, until=T
where event=E and seat=S and (free or expired)
-> 1 row changed: yours;  0: someone else
```

## Architecture

```text
users -> waiting room -> booking API -> seat store (transactions)
                             |-> payment provider
seat changes -> stream -> live map (SSE or polling)
```

## Payment after expiry

If payment succeeds after the hold lapsed and the seat is gone, refund automatically and say so.

## Common mistakes

- - Long database locks across user think time.
- - Cache as the source of truth for seats.
- - No limit per buyer.
- - Holds without expiry.
- - Ignoring late payments.

## Interview questions

**1. How stop two people buying one seat?**
A single atomic claim in the database, backed by a unique constraint.

**2. How hold seats during payment?**
A timestamped hold that others may take only after expiry.

**3. How hold four seats together?**
One transaction that succeeds only if all four are claimable.

**4. How serve huge demand?**
A virtual queue, cached event pages and rate limits.

**5. How keep the map fresh?**
Push or poll changes, accepting that the claim is authoritative.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const seats = new Map();
const claim = (s, u) => (seats.has(s) ? false : (seats.set(s, u), true));
console.log(claim('A1', 'x'), claim('A1', 'y'), seats.get('A1'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false x
```

The first claim wins; later ones are refused without overwriting.
