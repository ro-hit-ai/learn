# Forms and validation

A good form tells people what is wrong, where, and how to fix it, without nagging.

## Mental model

A form is a **helpful clerk** at a counter. They check your paperwork, point at the exact box that is wrong, and don't scold you while you're still writing.

## A validate function

```js
function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Name is required';
  if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = 'Enter a valid email';
  return errors;
}
```

## When to show errors

On blur and on submit; then update as the user fixes them.

## Accessibility

```jsx
<label htmlFor="email">Email</label>
<input id="email" aria-invalid={!!errors.email} aria-describedby="email-error" />
{errors.email && <p id="email-error">{errors.email}</p>}
```

Move focus to the first invalid field on submit.

## Submitting

Track `submitting`, disable the button to stop double submits, and show server errors (for example "email already registered") beside the field.

## Libraries

React Hook Form plus a schema library such as zod removes boilerplate in large forms.

Look at `client/src/pages/AuthForm.jsx` in this app for a complete example.

## Common mistakes

- Only validating on the client.
- Error text not linked to the input.
- Errors shown before the user has typed anything.
- Allowing double submission.
- Clearing the form when the server returns an error.

## Interview questions

**1. Why validate on both client and server?**
Client validation is for experience; the server is the only trustworthy check.

**2. How do you make errors accessible?**
Use labels, aria-invalid and aria-describedby, and move focus to the first error.

**3. How do you prevent double submits?**
Disable the button or ignore submits while a request is in flight.

**4. When should errors appear?**
After a field loses focus or on submit.

**5. What is schema validation?**
Describing the valid shape of data once and checking values against it.

## Key points

- A pure validate function returns an errors object.
- Link errors to inputs.
- Guard against double submit.
- The server always validates.
