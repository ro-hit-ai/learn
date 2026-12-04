# A framework for frontend design questions

## 5-minute revision card

**Key rules**

- Clarify users, devices and scope first.
- Draw components and data flow before details.
- Decide where each piece of state lives.
- Define the server API your UI needs.
- Cover loading, empty, error and accessibility.

**3 gotchas**

- Designing the backend and forgetting the screen.
- Naming libraries instead of explaining behaviour.
- Treating accessibility as an afterthought.

**3 interview one-liners**

- *RADIO?* Requirements, architecture, data model, interface, optimisations.
- *Server state vs UI state?* A cache of remote data versus what only this screen knows.
- *Normalised store?* Entities by id, with lists of ids.

---

**Track:** Senior · **Level:** CORE. The outline below (often called RADIO) is a widely used public structure.

## Mental model

You are the **architect of one room that many people use**: what they must do, which furniture holds what, what comes through the door, and what happens when the lights go out.

## The five steps

```text
R  requirements    users, core flows, devices, scale, out of scope
A  architecture    view, state/store, data layer, server
D  data model      entities, where they live, cache keys
I  interface       server API and component props/events
O  optimisations   performance, accessibility, errors, offline, i18n, security
```

## A default architecture

```text
+-----------+     +--------+     +------------+     +--------+
| components| --> | store  | --> | data layer | --> | server |
| (view)    | <-- | (state)| <-- | fetch/cache|     |        |
+-----------+     +--------+     +------------+     +--------+
```

## Normalising

```js
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const posts = [{ id: 'p1', likes: 1 }, { id: 'p2', likes: 4 }];
const store = { entities: byId(posts), feed: posts.map((p) => p.id) };
store.entities.p1 = { ...store.entities.p1, likes: 2 };
console.log(store.feed.map((id) => store.entities[id].likes).join());   // -> 2,4
```

One update changes every place that shows the entity.

## Performance vocabulary

| Metric | About | "Good" guidance |
|---|---|---|
| LCP | main content appears | within 2.5 s |
| INP | response to interaction | within 200 ms |
| CLS | layout stability | at most 0.1 |

## Every screen has states

```text
loading -> success | empty | error (with retry) ; plus offline and partial
```

## Common mistakes

- - Jumping into component code.
- - No API shape.
- - Ignoring slow networks and small screens.
- - Global state for everything.
- - No keyboard or screen reader path.

## Interview questions

**1. How do you approach a frontend design question?**
Clarify requirements, sketch the architecture, define data and interfaces, then deepen on performance, accessibility and failure.

**2. How do you decide where state lives?**
As close as possible to where it is used; shared or remote data goes into a store or query cache.

**3. What is different from backend design?**
Device limits, rendering, interaction latency, accessibility and unreliable networks dominate.

**4. How do you measure success?**
Core Web Vitals, error rates and task completion.

**5. What do you ask first?**
Who uses it, on what devices, which flows matter and what is out of scope.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const a = { user: { name: 'A' } };
const b = { ...a };
b.user.name = 'B';
console.log(a.user.name, a === b, a.user === b.user);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
B false true
```

Spread copies one level: the nested object is shared, so change detection based on references would miss or leak updates.
