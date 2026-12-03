# Milestone 1: skeleton and database

## 5-minute revision card

**Key rules**

- `createApp()` builds; `index.js` connects and listens.
- Fail fast on missing configuration.
- Health reports the database state.
- 404 and errors share one shape.
- Never crash on bad input.

**3 gotchas**

- Listening before the database connects.
- An error handler with three parameters is ordinary middleware.
- Returning HTML for unknown API routes.

**3 interview one-liners**

- *Why createApp?* Tests can use it without a port.
- *Where do secrets live?* Environment variables.
- *What does invalid JSON produce?* A 400 from your error handler.

---

**Track:** Senior · **Level:** CORE. Small milestone, long-term payoff.

## Mental model

Pour the **foundations and drains** before any walls: configuration in, errors out, health visible.

## Checkpoints

1. `config.js` reads and validates environment variables.
2. `app.js` exports `createApp()` with JSON parsing, health, 404, error handler.
3. `index.js` connects, then listens.
4. `AppError(status, code, message)`.

## Startup order

```text
read config -> connect database -> createApp() -> listen -> log "ready"
```

## Mapping errors

```js
const toStatus = (err) => (err.type === 'entity.parse.failed' ? 400 : err.status ?? 500);
console.log(toStatus({ type: 'entity.parse.failed' }), toStatus({}), toStatus({ status: 404 }));
// -> 400 500 404
```

Log unexpected errors with detail on the server; send a generic message to the client.

## Common mistakes

- - Hard-coding the connection string.
- - Swallowing startup errors.
- - Sending stack traces.
- - No 404 handler.
- - Forgetting `express.json` limits.

## Interview questions

**1. What should a health check report?**
That the process serves requests and whether critical dependencies are reachable.

**2. Liveness vs readiness?**
Liveness: restart me if not. Readiness: send me traffic only when I can serve.

**3. Why fail fast on config?**
A clear startup error beats confusing runtime failures.

**4. Where do you log errors?**
Once, centrally, with request context.

**5. How do you keep error responses safe?**
Known errors expose their message; unknown ones a generic one.
