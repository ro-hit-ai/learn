# React Server Components

## 5-minute revision card

**Key rules**

- Server components run on the server and send no component code to the browser.
- They cannot use state, effects or browser APIs.
- `'use client'` marks the boundary into client code.
- Props crossing the boundary must be serialisable.
- Server functions are public endpoints: authorise them.

**3 gotchas**

- `'use client'` also pulls that module's imports into the client bundle.
- Ordinary functions cannot be passed as props across the boundary.
- There is no "use server" directive for marking server components.

**3 interview one-liners**

- *RSC vs SSR?* SSR makes initial HTML; RSC decides which components ever run in the browser.
- *use server marks?* Functions the client may call on the server.
- *Benefit?* Less client JavaScript and direct data access.

---

**Track:** Senior · **Level:** CORE. Server Components need a framework or bundler that supports them, so the practice here models the rules in a plain React app.

## Mental model

A **restaurant**: the kitchen (server) prepares the dish using ingredients customers never touch; only the parts you interact with, such as the pepper grinder, come to your table (client).

## The tree

```text
Page (server, reads database)
  Article (server, renders markdown with a large library)
    LikeButton ('use client', has state)
```

## A server component

```jsx
export async function Notes({ db }) {
  const notes = await db.notes.findAll();
  return <ul>{notes.map((n) => <li key={n.id}>{n.title}</li>)}</ul>;
}
```

## The boundary

```text
LikeButton.jsx
  'use client'
  import { useState } from 'react'
  export default function LikeButton() { ... }
```

A client component can still receive server-rendered elements as `children`.

## Serialisation

```js
const sent = JSON.parse(JSON.stringify({ id: 1, onClick: () => {}, missing: undefined }));
console.log(Object.keys(sent).join());   // -> id
```

JSON is only an analogy: the real protocol supports more types, such as dates, maps and promises, but not arbitrary functions or class instances.

## Common mistakes

- - Marking the whole app as client.
- - Passing secrets as props to client components.
- - Trusting server function arguments.
- - Fetching in a client effect what the server could provide.
- - Expecting state in a server component.

## Interview questions

**1. What are Server Components?**
Components rendered ahead of the client in a server environment whose code is not shipped to the browser.

**2. How differ from server-side rendering?**
SSR produces HTML and then hydrates the same components; server components never hydrate.

**3. What does use client do?**
Declares the entry point where modules become part of the client bundle.

**4. What can cross the boundary?**
Serialisable values, elements and server functions.

**5. Security concern with server functions?**
Anyone can call them, so validate input and check authorisation inside.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const user = { name: 'Asha', passwordHash: 'h', greet() { return 'hi'; } };
const wire = JSON.parse(JSON.stringify(user));
console.log(Object.keys(wire).join(), typeof wire.greet);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
name,passwordHash undefined
```

The method is dropped but the sensitive field travels. Select the fields you send; serialisation does not protect secrets.
