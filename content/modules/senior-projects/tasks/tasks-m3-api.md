# Milestone 3: tasks API with ownership

## 5-minute revision card

**Key rules**

- Every query includes the owner.
- Other people's records are 404.
- Whitelist updatable fields.
- Clamp page and limit.
- Index what you filter and sort.

**3 gotchas**

- `findById` then forgetting the owner check.
- Passing `req.body` straight to an update.
- An unbounded `limit`.

**3 interview one-liners**

- *How enforce ownership?* Put userId in the query filter.
- *201 or 200 on create?* 201.
- *Why clamp limit?* To bound work per request.

---

**Track:** Senior · **Level:** CORE. Ownership bugs are among the most common serious flaws in real products.

## Mental model

Each user has a **private drawer**. Your queries never open "drawer 57"; they open "**my** drawer, item 57".

## Checkpoints

1. Task model with an index on `userId`.
2. Create and list.
3. Update and delete scoped by owner.
4. Filtering, pagination, invalid ids.

## Ownership in the query

```js
const tasks = [{ id: 1, userId: 'a' }, { id: 2, userId: 'b' }];
const find = (id, userId) => tasks.find((t) => t.id === id && t.userId === userId) ?? null;
console.log(find(2, 'a'));          // -> null
console.log(find(2, 'b').id);       // -> 2
```

## Pagination

Return `total` and `pages` so the client can draw controls.

## Common mistakes

- - Checking ownership after modifying.
- - Returning 500 for a malformed id.
- - Letting clients set `userId`.
- - Missing validators on update.
- - No sort order, so pages shift.

## Interview questions

**1. How do you prevent users accessing others' data?**
Scope every query by the authenticated user, and test it with two users.

**2. 403 or 404 for another user's record?**
404 hides existence; 403 is fine when existence is not sensitive.

**3. What is mass assignment?**
Clients setting fields you did not intend because the body is passed through.

**4. Offset pagination weakness?**
Slow at large offsets and items can shift; cursor pagination avoids both.

**5. Which index here?**
Compound on userId and the sort field.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const body = { title: 'x', userId: 'someone-else', isAdmin: true };
const allowed = ['title', 'status'];
const clean = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));
console.log(JSON.stringify(clean));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
{"title":"x"}
```

Whitelisting drops every field you did not ask for, including the dangerous ones.
