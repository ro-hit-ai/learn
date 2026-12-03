# Milestone 1: catalogue API

## 5-minute revision card

**Key rules**

- Authorisation is checked on the server for every write.
- Integers for price and stock.
- Escape search text.
- Clamp page size.
- Public reads need no login.

**3 gotchas**

- Accepting 9.99 as a price.
- Using raw user text in a regex.
- 401 and 403 swapped.

**3 interview one-liners**

- *401 vs 403?* Not logged in versus not allowed.
- *Why escape regex?* User text must be literal.
- *Where define the admin?* Configuration or a role field, never a client flag.

---

**Track:** Senior · **Level:** CORE.

## Mental model

The catalogue is a **shop window**: everyone may look, only staff may rearrange it.

## Checkpoints

1. Product model and validation.
2. Admin-only create.
3. List with search and pagination.
4. Detail with 404.

## Escaping

```js
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
console.log(new RegExp(escape('a+b')).test('a+b'));    // -> true
console.log(new RegExp(escape('.*')).test('anything')); // -> false
```

## Common mistakes

- - Role taken from the request body.
- - No upper limit.
- - Returning internal fields.
- - Search without an index plan.
- - Silent coercion of strings to numbers.

## Interview questions

**1. How would you implement roles?**
A role stored server-side, checked by middleware, with ownership checks where relevant.

**2. How scale product search?**
Indexes for prefix queries; a text or search engine for relevance.

**3. Why reject rather than coerce bad input?**
Silent coercion hides client bugs and corrupts data.

**4. What would you cache?**
Popular product reads, with invalidation on update.

**5. Which pagination for a large catalogue?**
Cursor based on a sort key.
