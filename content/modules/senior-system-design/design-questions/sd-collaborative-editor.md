# Design: collaborative editor

## 5-minute revision card

**Key rules**

- Apply local edits immediately.
- All replicas must converge.
- Send operations, not whole documents.
- Persist a log plus snapshots.
- Presence is temporary and separate.

**3 gotchas**

- Positions that shift under concurrent inserts.
- Undo that removes other people's work.
- An operation log that grows for ever.

**3 interview one-liners**

- *OT?* Transform operations against concurrent ones, usually with a central server.
- *CRDT?* Data designed so concurrent changes merge in any order.
- *Awareness?* Cursors and who is online.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

Two people editing a paper by saying **"insert at position 5"** will clash once either has added text. Saying **"insert after that particular letter"** still makes sense.

## The problem

```text
start: "ac"
A inserts "b" at 1 -> "abc"
B inserts "x" at 2 -> "acx"
apply B's op on A's text at 2 -> "abxc"   wrong: x was meant after c
```

## Transforming positions

```js
const transform = (op, other) => (other.pos <= op.pos ? { ...op, pos: op.pos + other.text.length } : op);
const apply = (s, op) => s.slice(0, op.pos) + op.text + s.slice(op.pos);
const a = { pos: 1, text: 'b' }, b = { pos: 2, text: 'x' };
console.log(apply(apply('ac', a), transform(b, a)));   // -> abcx
console.log(apply(apply('ac', b), transform(a, b)));   // -> abcx
```

Ties at the same position need a rule such as comparing user ids.

## CRDT idea

Every character has a unique, ordered identifier; deletes leave markers; merging is a union.

## Architecture

```text
editor <-> ws <-> session server (per document) -> op log -> snapshots
                        |-> presence (memory, expiring)
offline: queue local ops -> send on reconnect -> merge
```

## Common mistakes

- - Last write wins on whole documents.
- - Waiting for the server before showing typing.
- - Splitting one document across servers without coordination.
- - No compaction.
- - Skipping permission checks on operations.

## Interview questions

**1. OT or CRDT?**
OT is compact and suits a central server but is intricate; CRDTs merge without coordination and suit offline use at the cost of metadata.

**2. How scale?**
Assign each document to one session server and spread documents across servers.

**3. How store history?**
Append operations, snapshot periodically and compact.

**4. How handle offline edits?**
Keep a local operation queue and merge on reconnect.

**5. How is undo defined?**
Undo the user's own operations, transformed against later ones.
