# Error handling strategy

## 5-minute revision card

**Key rules**

- Handle expected failures; crash on unknown state.
- Translate errors in one place.
- Never leak internals to clients.
- Retry only what is safe and transient.
- Keep the original error as cause.

**3 gotchas**

- A rejected promise nobody handles ends the process by default.
- return without await skips the surrounding catch.
- Retrying a non-idempotent request can charge twice.

**3 interview one-liners**

- *Operational error?* An expected failure such as timeout or invalid input.
- *Error.cause?* The underlying error kept with the new one.
- *Backoff with jitter?* Growing randomised delays that avoid retry storms.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**A hospital triage**: some patients get a plain explanation, some are retried, and an unknown contamination means closing the room and starting clean.

## Flow

```text
service throws AppError(status, code)
   -> Express error handler
        known   -> status + { error: { code, message } }
        unknown -> log with stack, 500 generic
```

## Express 5

Errors and rejected promises from handlers reach the error handler.

```js
// Not run here: fragment of an Express app
app.get('/notes/:id', async (req, res) => {
  const note = await notes.find(req.params.id);
  if (!note) throw new AppError(404, 'NOT_FOUND', 'Note not found');
  res.json(note);
});
```

## Cause

```js
const low = new Error('ECONNRESET');
const high = new Error('Could not load user', { cause: low });
console.log(high.message, '<-', high.cause.message);   // -> Could not load user <- ECONNRESET
```

## The missing await

```js
async function f() { try { return Promise.reject(new Error('x')); } catch { return 'caught'; } }
f().then(console.log, (e) => console.log('escaped', e.message));
// output:
//   escaped x
```

## Common mistakes

- - Catching and ignoring.
- - Sending stack traces to clients.
- - Throwing strings.
- - Retrying validation errors.
- - Continuing after uncaughtException.

## Interview questions

**1. Operational versus programmer errors?**
Expected runtime failures you handle, versus bugs that leave unknown state and should be fixed, often after restarting.

**2. What on unhandled rejection?**
Log it and exit, letting a supervisor restart; fix the missing handling.

**3. Where should HTTP mapping live?**
In one boundary such as an error middleware.

**4. How retry well?**
Limited attempts, exponential backoff with jitter, only transient and idempotent operations, respecting deadlines.

**5. Why custom error classes?**
They carry status and codes and allow reliable instanceof checks.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
async function main() {
  try { [1].forEach(async () => { await null; throw new Error('inside'); }); console.log('no error caught'); }
  catch { console.log('caught'); }
}
process.on('unhandledRejection', (e) => console.log('unhandled', e.message));
main();
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
no error caught
unhandled inside
```

`forEach` ignores the returned promises, so the rejection escapes the `try`.
