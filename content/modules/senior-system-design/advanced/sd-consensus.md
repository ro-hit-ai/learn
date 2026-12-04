# Leader election and consensus

## 5-minute revision card

**Key rules**

- Decisions need a majority.
- Terms number each leadership period.
- A node accepts only newer terms.
- A lease expires; a paused holder may not notice.
- Fencing tokens let storage reject old holders.

**3 gotchas**

- Two leaders after a long pause.
- A lock without expiry that is never released.
- Writing your own consensus protocol.

**3 interview one-liners**

- *Five nodes tolerate?* Two failures.
- *Split brain?* Two leaders acting at once.
- *Fencing token?* A number that increases with each grant.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

A **committee** that can only decide with more than half present. Two rooms cut off from each other cannot both have more than half, so only one can decide.

## Raft in a picture

```text
follower --timeout--> candidate --majority votes--> leader
    ^                     |                           |
    +---- sees higher term+---------------------------+
leader: append entry -> followers ack -> committed once a majority has it
```

Randomised election timeouts make ties unlikely.

## Tolerance

```js
const tolerates = (n) => Math.floor((n - 1) / 2);
console.log([3, 4, 5, 7].map(tolerates).join());   // -> 1,1,2,3
```

## The paused holder

```text
A gets lease(token 33) -> A pauses (GC) ......... A wakes, writes with 33
                          lease expires, B gets token 34, writes
storage: rejects 33 because it has already seen 34
```

```js
function storage() {
  let highest = 0;
  return (token) => (token < highest ? 'rejected' : ((highest = token), 'written'));
}
const write = storage();
console.log(write(33), write(34), write(33));   // -> written written rejected
```

## In practice

Use a proven system (the database's elections, etcd, ZooKeeper, a managed lock) rather than building one.

## Common mistakes

- - Even-sized clusters expecting extra tolerance.
- - Trusting clocks for exclusivity.
- - Lease without fencing for writes that matter.
- - Spreading a quorum over slow links without need.
- - Using a lock where an atomic update works.

## Interview questions

**1. Why is a majority required?**
Any two majorities overlap, so conflicting decisions cannot both be accepted.

**2. How does Raft elect a leader?**
A follower times out, starts a new term, requests votes and becomes leader with a majority; nodes vote once per term.

**3. Is a distributed lock enough to protect a resource?**
Not by itself; the resource should check a fencing token because holders can stall past expiry.

**4. When do you need consensus?**
For leader election, membership, configuration and locks where disagreement would corrupt data.

**5. What is the cost?**
Extra round trips and unavailability without a majority.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const majority = (n) => Math.floor(n / 2) + 1;
const left = 2, right = 3, total = 5;
console.log(left >= majority(total), right >= majority(total));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
false true
```

Only the side holding at least three of five can make progress.
