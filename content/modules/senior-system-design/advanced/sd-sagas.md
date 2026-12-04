# Distributed transactions and sagas

## 5-minute revision card

**Key rules**

- Prefer keeping an invariant inside one service.
- A saga is local transactions plus compensations.
- Compensate in reverse order.
- Every step and compensation must be retryable.
- Persist saga state.

**3 gotchas**

- A compensation is a new action, not a rollback: an email cannot be unsent.
- Other requests can see intermediate states.
- Losing the coordinator's memory mid-saga.

**3 interview one-liners**

- *2PC weakness?* Participants wait, holding locks, if the coordinator fails.
- *Orchestration vs choreography?* A central conductor versus services reacting to events.
- *Semantic lock?* A pending state that warns others the data is not final.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Booking a trip: flight, then hotel, then car. If the car fails you **cancel** the hotel and the flight. You cannot pretend they never happened; you perform new cancelling actions.

## Two-phase commit

```text
coordinator -> all: prepare?   all: yes (locks held)
coordinator -> all: commit
        crash here => participants are stuck waiting
```

## Saga

```text
reserve stock -> charge card -> book courier
      |               |              X fails
 release stock <- refund card <-----+
```

```js
async function saga(steps, log) {
  const done = [];
  try {
    for (const s of steps) { await s.run(); done.push(s); log.push(s.name); }
    return 'completed';
  } catch {
    for (const s of done.reverse()) { await s.undo(); log.push('undo ' + s.name); }
    return 'compensated';
  }
}
const ok = (name) => ({ name, run: async () => {}, undo: async () => {} });
const log = [];
console.log(await saga([ok('stock'), ok('card'), { name: 'courier', run: async () => { throw new Error(); } }], log));   // -> compensated
console.log(log.join(', '));   // -> stock, card, undo card, undo stock
```

## Styles

| | orchestration | choreography |
|---|---|---|
| flow | explicit in one place | spread across event handlers |
| coupling | to the orchestrator | to event shapes |
| debugging | easier | harder as it grows |

## Ordering steps

Do reversible steps first and irreversible ones (sending, shipping) last.

## Common mistakes

- - No persisted state to resume from.
- - Compensations that can fail with no retry.
- - Showing intermediate states as final.
- - Publishing events outside the local transaction.
- - Using sagas where one database transaction would do.

## Interview questions

**1. How do you keep data consistent across services?**
Usually with sagas: local transactions linked by messages, compensations on failure, idempotent steps and an outbox.

**2. Why avoid two-phase commit?**
It couples availability to every participant and blocks when the coordinator fails.

**3. What if compensation fails?**
Retry with backoff, then escalate to a repair queue for a human; it must not be dropped.

**4. What isolation do sagas give?**
Little; use pending states, version checks or ordering to limit anomalies.

**5. Where should irreversible actions go?**
As late as possible, after everything that can fail.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const done = [];
for (const s of ['a', 'b', 'c']) done.push(s);
console.log(done.reverse().join());
console.log(done[0]);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
c,b,a
c
```

reverse changes the array in place, giving the compensation order.
