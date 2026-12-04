# Role-based access control

## 5-minute revision card

**Key rules**

- Deny unless a rule allows.
- Check permissions, not role names, in code.
- Check the resource, not just the route.
- Keep policy in one place.
- Log denied sensitive actions.

**3 gotchas**

- Roles inside a long-lived token go stale.
- List endpoints need the same filtering as detail endpoints.
- 401 and 403 mean different things.

**3 interview one-liners**

- *401 vs 403?* Not authenticated versus not allowed.
- *RBAC vs ABAC?* Decisions from roles versus from attributes and context.
- *Least privilege?* Grant only what the task needs.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Job titles map to keys on a ring**, and some doors additionally require that the desk inside is yours.

## Model

```text
user -> roles -> permissions ("note:delete")
decision = permission AND (any resource OR owns resource)
```

## Deny by default

```js
const perms = { editor: ['note:update'] };
const can = (role, p) => perms[role]?.includes(p) ?? false;
console.log(can('editor', 'note:update'), can('ghost', 'note:update'));   // -> true false
```

## Where to enforce

```text
route middleware: coarse permission
service: ownership and state rules
query: filter by tenant or owner
```

## Common mistakes

- - if role === 'admin' scattered everywhere.
- - Hiding UI as the only control.
- - Forgetting bulk and export endpoints.
- - Default allow for unknown actions.
- - Client-supplied roles.

## Interview questions

**1. How implement RBAC?**
Map roles to permissions, check permissions centrally and verify ownership or tenancy on each resource.

**2. When is RBAC not enough?**
When decisions depend on attributes such as department, time or relationships.

**3. How handle multi-tenancy?**
Scope every query by tenant and test cross-tenant access.

**4. Where should checks live?**
On the server near the data operation.

**5. How test authorisation?**
A table of roles against actions, including denials.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const roles = { admin: ['*'], user: ['read'] };
const can = (rs, p) => rs.some((r) => roles[r].includes(p) || roles[r].includes('*'));
console.log(can([], 'read'), can(['user', 'admin'], 'delete'), [].every(Boolean));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
false true true
```

`some` on no roles is false, while `every` on an empty array is true: a check built on `every` would allow users with no requirements met.
