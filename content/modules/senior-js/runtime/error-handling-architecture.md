# Error handling architecture

## 5-minute revision card

**Key rules**

- Throw `Error` objects, with a stable `code`.
- Catch only where you can add value: recover, translate or report.
- Preserve the original with `{ cause }`.
- Operational errors are expected; programmer errors are bugs to fix.
- Every promise needs an owner that handles rejection.

**3 gotchas**

- `try/catch` does not catch errors thrown later in a callback.
- `return promise` inside `try` skips the catch; use `return await`.
- A `finally` that returns overrides errors.

**3 interview one-liners**

- *Operational vs programmer error?* Expected failure to handle versus a bug to fix.
- *Why error codes?* Messages change; codes are a contract.
- *What is a global handler for?* Logging and clean shutdown, not recovery.

---

**Track:** Senior · **Level:** CORE. Senior reviews look hardest at failure paths.

## Mental model

Errors are **incident reports travelling up a company**. Each level may fix it, add context and pass it on, or turn it into a customer-friendly reply. Silently binning a report is how outages become mysteries.

## Typed errors with causes

```js
class RepositoryError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'RepositoryError';
    this.code = 'REPO_FAILED';
  }
}
try {
  try {
    JSON.parse('{bad');
  } catch (err) {
    throw new RepositoryError('could not load user', { cause: err });
  }
} catch (e) {
  console.log(e.code);          // -> REPO_FAILED
  console.log(e.cause.name);    // -> SyntaxError
}
```

## Where to catch

```text
low level   : throw, add context (cause)
middle      : translate into domain errors, retry transient failures
boundary    : one handler -> log once, respond safely
```

## Async traps

```js
async function fails() { throw new Error('boom'); }
async function wrong() { try { return fails(); } catch { return 'caught'; } }
async function right() { try { return await fails(); } catch { return 'caught'; } }
wrong().catch((e) => console.log('escaped', e.message));
right().then((v) => console.log(v));
// output:
//   caught
//   escaped boom
```

## finally

```js
function odd() { try { throw new Error('lost'); } finally { return 'swallowed'; } }
console.log(odd());   // -> swallowed
```

## Process level

Handle `uncaughtException` and `unhandledRejection` to log and exit; a supervisor restarts a clean process. In browsers, report through `error` and `unhandledrejection` events and React error boundaries.

## Common mistakes

- - Catching and ignoring.
- - Logging the same error at every layer.
- - Sending stack traces to clients.
- - Using exceptions for normal control flow in hot paths.
- - Continuing after an unknown fatal error.

## Interview questions

**1. How would you design error handling for an API?**
Domain errors with codes and status mapping, thrown low and translated at boundaries, one central handler that logs with context and returns a consistent safe shape, and monitoring on unknown errors.

**2. What is the difference between operational and programmer errors?**
Operational errors such as timeouts or bad input are expected and handled; programmer errors indicate bugs, and the safest response is to log, fail the request and fix the code.

**3. Why return await inside try?**
Without await the promise is returned before it settles, so its rejection bypasses the surrounding catch.

**4. Exceptions or result objects?**
Result values make expected failures explicit in signatures; exceptions suit unexpected conditions and avoid threading errors through every layer. Be consistent.

**5. What do you do on unhandledRejection in production?**
Log it with context and shut down gracefully, since the process state may be inconsistent.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
function f() {
  try {
    throw new Error('a');
  } catch (e) {
    console.log('catch ' + e.message);
    return 'from catch';
  } finally {
    console.log('finally');
  }
}
console.log(f());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
catch a
finally
from catch
```

The return value is computed in `catch`, `finally` runs before the function actually returns, and it does not return anything itself.
