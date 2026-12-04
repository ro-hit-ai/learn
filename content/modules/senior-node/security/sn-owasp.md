# OWASP risks for Node APIs

## 5-minute revision card

**Key rules**

- Check ownership on every object access.
- Validate type and shape of input.
- Return only fields the caller may see.
- Limit sizes, rates and time.
- Keep dependencies and configuration current.

**3 gotchas**

- A JSON body can turn a string field into a query operator.
- Copying request keys into objects can pollute prototypes.
- Hiding a button is not authorisation.

**3 interview one-liners**

- *IDOR?* Reading another user's object by changing an id.
- *Mass assignment?* Client sets fields like role through a blind update.
- *SSRF?* The server is tricked into requesting internal addresses.

---

**Track:** Senior · **Level:** CORE. Practise only on code you own or are authorised to test.

## Mental model

A **building with many doors**: a visitor badge gets you in, but every room still checks whether this badge may enter it.

## Request path

```text
input -> authenticate -> authorise (this object?) -> validate -> act -> filter output
```

## Operator injection

```js
const body = JSON.parse('{"email":"a@b.co","password":{"$ne":null}}');
console.log(typeof body.password, typeof body.password === 'string');   // -> object false
```

Passed straight into a database query, that object would match any password. Require strings, and compare password hashes in code.

## Mass assignment

```js
const update = { name: 'x', role: 'admin' };
const allowed = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => ['name'].includes(k)));
console.log(JSON.stringify(allowed(update)));
// output:
//   {"name":"x"}
```

## SSRF

If users supply URLs, allow-list protocols and hosts, resolve and reject private addresses and do not follow redirects blindly.

## Common mistakes

- - Trusting ids from the client.
- - Updating documents with the raw body.
- - Recursive merge without key checks.
- - Verbose errors.
- - Secrets in the repository.

## Interview questions

**1. Top API risk?**
Broken object level authorisation: not verifying the caller may access that specific record.

**2. Prevent injection?**
Validate types, use parameterised queries and never build commands from strings.

**3. What is prototype pollution?**
Attacker keys such as __proto__ modifying shared prototypes during merging.

**4. Prevent mass assignment?**
Explicit allow lists or strict schemas.

**5. XSS versus CSRF?**
Injected script running in your origin, versus another site making the browser send authenticated requests.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const settings = {};
const input = JSON.parse('{"__proto__": {"admin": true}}');
function merge(t, s) { for (const k in s) { if (typeof s[k] === 'object') merge(t[k] ??= {}, s[k]); else t[k] = s[k]; } }
merge(settings, input);
console.log({}.admin);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true
```

`t['__proto__']` is `Object.prototype`, so the merge wrote onto every object. Skip dangerous keys or use null-prototype objects and Maps.
