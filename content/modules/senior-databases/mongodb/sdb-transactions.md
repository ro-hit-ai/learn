# Transactions

## 5-minute revision card

**Key rules**

- Prefer one-document atomicity when the model allows.
- Transactions need a replica set or sharded cluster.
- Pass the session to every operation inside.
- The callback may run more than once.
- Keep transactions short.

**3 gotchas**

- An operation without the session happens outside the transaction.
- Parallel operations on one session are not supported.
- Side effects such as email inside the callback may repeat.

**3 interview one-liners**

- *Why retries?* Transient errors and write conflicts are normal.
- *Guarding balance?* Put the condition in the update filter.
- *Abort?* Throw inside the callback.

---

**Track:** Senior · **Level:** CORE. This lab needs a replica set, which the steps create on its own port.

## Mental model

A **sealed envelope of changes**: either the whole envelope is delivered or none of it.

## Shape

```text
session.withTransaction
  debit  (only if balance enough)
  credit
  ledger insert
commit   -- or abort on any throw
```

## Conditional update

```js
import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27020/?directConnection=true');
const db = client.db('lab_demo_tx');
await db.dropDatabase();
await db.collection('a').insertOne({ _id: 1, balance: 5 });
const r = await db.collection('a').updateOne({ _id: 1, balance: { $gte: 10 } }, { $inc: { balance: -10 } });
console.log(r.modifiedCount);   // -> 0
await db.dropDatabase();
await client.close();
```

## Abort

```js
import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27020/?directConnection=true');
const db = client.db('lab_demo_tx2');
await db.dropDatabase();
await db.createCollection('x');
await client.withSession((s) => s.withTransaction(async () => { await db.collection('x').insertOne({}, { session: s }); throw new Error('stop'); })).catch((e) => console.log(e.message));
console.log(await db.collection('x').countDocuments());
// output:
//   stop
//   0
await db.dropDatabase();
await client.close();
```

## Common mistakes

- - Forgetting the session option.
- - Long transactions waiting on users or networks.
- - Checking balance in a separate read without protection.
- - Promise.all inside a transaction.
- - Using transactions to fix a poor model.

## Interview questions

**1. When do you need a transaction in MongoDB?**
When several documents must change atomically and cannot be modelled as one.

**2. What isolation do they give?**
A consistent snapshot for the transaction, with conflicts aborting writers.

**3. What does withTransaction do?**
Starts, commits and retries on transient errors.

**4. Why a replica set?**
Transactions rely on the replication log.

**5. Alternative across services?**
Sagas and an outbox with idempotent steps.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
let attempts = 0;
let emails = 0;
async function withRetry(fn) { for (;;) { try { return await fn(); } catch (e) { if (!e.transient) throw e; } } }
withRetry(async () => { emails++; if (++attempts < 3) throw Object.assign(new Error(), { transient: true }); }).then(() => console.log(attempts, emails));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
3 3
```

The whole callback repeats, including side effects. Do those after commit.
