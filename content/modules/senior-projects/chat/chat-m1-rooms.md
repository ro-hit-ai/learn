# Milestone 1: auth and rooms

## 5-minute revision card

**Key rules**

- Membership is server-side state.
- Joining twice is harmless.
- Validate names.
- Unknown rooms are 404.
- Everything needs a login.

**3 gotchas**

- Duplicate members with `$push`.
- Trusting a member id from the body.
- Returning every member's email.

**3 interview one-liners**

- *Idempotent join?* Use $addToSet.
- *Where is membership checked?* On every protected action.
- *What to expose?* Only what the UI needs.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **guest list per room**, held by the door staff, not by the guests.

## Checkpoints

1. Auth from your previous projects.
2. Create and list rooms with a `joined` flag.
3. Idempotent join.

## Set semantics

```js
const members = new Set(['a']);
members.add('a').add('b');
console.log(members.size);   // -> 2
```

## Common mistakes

- - Letting the client declare membership.
- - Unbounded member arrays for huge rooms.
- - No index for lookups.
- - Leaking private rooms.
- - Forgetting validation.

## Interview questions

**1. How model membership at large scale?**
A separate membership collection indexed by room and by user.

**2. How handle private rooms?**
Invitations checked server-side, and do not list them to outsiders.

**3. Why is idempotency useful for join?**
Retries and double clicks cause no harm.

**4. What would you index?**
Membership lookups and messages by room and id.

**5. How would you delete a room?**
Authorise, remove or archive messages, and notify connected members.
