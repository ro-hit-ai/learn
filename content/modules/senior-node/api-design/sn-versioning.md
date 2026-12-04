# API versioning

## 5-minute revision card

**Key rules**

- Adding optional things is usually safe.
- Removing or changing meaning breaks clients.
- Share business logic; adapt at the edge.
- Announce dates for removal.
- Measure who still uses the old version.

**3 gotchas**

- Adding an enum value can break strict clients.
- Making an optional input required is breaking.
- Copying the whole codebase per version doubles every bug.

**3 interview one-liners**

- *Common schemes?* Path, header or date-based versions.
- *Tolerant reader?* Clients ignore fields they do not know.
- *Sunset header?* Announces when a resource will stop working.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **power socket standard**: you may add new sockets, but changing the shape of the old one strands every appliance.

## Where adapters sit

```text
v1 request -> v1 adapter --\
                             shared service
v2 request -> v2 adapter --/
```

## Deprecation headers

`Deprecation` (RFC 9745) carries the date from which something is deprecated, written as `@` plus Unix seconds. `Sunset` (RFC 8594) carries the date it stops working, as an HTTP date.

```js
console.log('@' + Date.UTC(2026, 0, 1) / 1000);   // -> @1767225600
```

## Breaking or not

```text
safe:      new endpoint, new optional field in request, new field in response
breaking:  remove/rename field, change type, new required input, different default
```

## A strict client

```js
const v1 = (body) => { if (Object.keys(body).join() !== 'name') throw new Error('unexpected shape'); return body.name; };
try { v1({ name: 'a', nick: 'b' }); } catch (e) { console.log(e.message); }
// output:
//   unexpected shape
```

Document that clients must tolerate new fields.

## Common mistakes

- - Breaking changes without a version.
- - Versioning every tiny change.
- - No deprecation timeline.
- - Duplicated services per version.
- - Never removing old versions.

## Interview questions

**1. What is a breaking change?**
One that makes an existing correct client fail or behave differently.

**2. Path or header versioning?**
Paths are visible and easy to cache and test; headers keep URLs stable but are less obvious.

**3. How retire a version?**
Announce, send deprecation headers, track usage, contact users and remove after the date.

**4. How avoid new versions?**
Additive changes, optional fields and tolerant readers.

**5. What about databases?**
Expand, migrate and contract so both versions work during change.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const v2 = { fullName: 'Asha Rao', tags: [] };
const toV1 = ({ fullName }) => ({ name: fullName });
console.log(JSON.stringify(toV1(v2)));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
{"name":"Asha Rao"}
```

The adapter keeps the old contract while the core uses the new shape.
