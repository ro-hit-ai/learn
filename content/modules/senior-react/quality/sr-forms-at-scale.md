# Forms at scale

## 5-minute revision card

**Key rules**

- Validate on the server even when the client validates.
- Show an error after the user has had a chance to answer.
- Link each error to its field.
- Prevent double submission.
- Keep field state as local as possible.

**3 gotchas**

- Re-rendering a huge form on every keystroke.
- Unchecked checkboxes are missing from FormData.
- Number inputs still give strings.

**3 interview one-liners**

- *Read a form without state?* new FormData(event.currentTarget).
- *Link error to field?* aria-describedby plus aria-invalid.
- *When validate?* On blur or submit first, then live once an error shows.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A good form is a **helpful clerk**: lets you fill the sheet in peace, points at exactly what is wrong, keeps what you wrote, and never files the same sheet twice.

## Life of a submission

```text
submit -> prevent default -> read values -> validate
   invalid: show errors, focus first bad field
   valid:   disable button -> send -> success | map server errors back to fields
```

## FormData

```js
const fd = new FormData();
fd.append('qty', '3'); fd.append('tag', 'a'); fd.append('tag', 'b');
console.log(Object.fromEntries(fd).tag, fd.getAll('tag').join(','), typeof fd.get('qty'));   // -> b a,b string
console.log(fd.get('missing'));   // -> null
```

## A pure validator

```js
const validate = (v) => {
  const errors = {};
  if (!v.email.includes('@')) errors.email = 'Enter a valid email';
  if (v.password.length < 8) errors.password = 'Use at least 8 characters';
  return errors;
};
console.log(Object.keys(validate({ email: 'a', password: 'longenough' })).join());   // -> email
```

Pure validators can be tested alone and shared with the server.

## Scaling

Form libraries subscribe each field separately and plug in schema validators. Reach for one when forms are large, dynamic or repeated.

## Common mistakes

- - Clearing input after a failed submit.
- - Errors shown on first keystroke.
- - Colour as the only error signal.
- - Client validation treated as security.
- - Placeholder used as the label.

## Interview questions

**1. Controlled versus uncontrolled forms?**
Controlled gives live access and derived UI; uncontrolled reads values on submit and renders less.

**2. How handle server validation errors?**
Return field-keyed errors and display them like client errors, keeping the input.

**3. How prevent double submits?**
Disable while pending and make the endpoint idempotent where it matters.

**4. How make errors accessible?**
Labels, aria-invalid, aria-describedby, an announced summary and focus on the first error.

**5. Why do large forms lag?**
State held high up re-renders everything on each keystroke.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const fd = new FormData();
fd.append('name', '  ');
console.log(Boolean(fd.get('name')), Boolean(fd.get('name').trim()), Number(fd.get('name')));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true false 0
```

A string of spaces is truthy, empty after trimming, and converts to zero. Validate the trimmed text before converting.
