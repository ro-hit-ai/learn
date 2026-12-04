# Event sourcing and CQRS

## 5-minute revision card

**Key rules**

- Events are facts in the past tense and are never edited.
- State is a fold over events.
- Read models are rebuildable.
- Version your event shapes.
- Use it only where history matters.

**3 gotchas**

- Putting commands in the event log as if they had happened.
- Read models lag, surprising users.
- Personal data that must be deleted from an immutable log.

**3 interview one-liners**

- *CQRS?* Different models for changing data and reading it.
- *Snapshot?* Saved state so replay starts later.
- *Projection?* A read model built from events.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

A **bank statement**: the balance is not stored as the truth; it is the result of every deposit and withdrawal. Corrections are new lines, never erasures.

## Shape

```text
command -> validate -> append event -> event store
                                          |
                              +-----------+-----------+
                              v                       v
                        balance view            audit view
```

## Folding

```js
const apply = (s, e) => e.type === 'Deposited' ? s + e.amount : e.type === 'Withdrawn' ? s - e.amount : s;
const events = [{ type: 'Deposited', amount: 100 }, { type: 'Withdrawn', amount: 30 }];
console.log(events.reduce(apply, 0));   // -> 70
```

## Concurrency

Append with an expected version: if the stream moved on, reload, revalidate and retry.

## Snapshots and replay

Store state every N events; load the snapshot and apply the rest. Projections can be dropped and rebuilt when their shape changes.

## Costs

More moving parts, eventual consistency, schema evolution, and tooling. Most applications need an audit table, not full event sourcing.

## Common mistakes

- - Applying it to the whole system by default.
- - Events named like commands.
- - Side effects during replay (resending emails).
- - No version field.
- - Assuming the read side is instant.

## Interview questions

**1. What is event sourcing?**
Storing changes as an append-only sequence of events and deriving current state from them.

**2. Do CQRS and event sourcing require each other?**
No; each can be used alone, though they combine naturally.

**3. How handle a changed event format?**
Keep old events and upcast them to the new shape when reading.

**4. How do you delete personal data?**
Keep it outside the log or encrypt per subject and destroy the key.

**5. What goes wrong on replay?**
External side effects repeat unless projections are kept free of them.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const events = [1, 2, 3];
const snapshot = { at: 2, total: 3 };
console.log(events.slice(snapshot.at).reduce((a, b) => a + b, snapshot.total));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
6
```

The snapshot covers the first two events; only the third is applied.
