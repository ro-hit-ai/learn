# Milestone 3: Docker and CI

## 5-minute revision card

**Key rules**

- Pin the Node major version.
- Copy manifests and `npm ci` before the source.
- Run as a non-root user.
- Keep secrets and `node_modules` out of the context.
- CI runs on every pull request.

**3 gotchas**

- `COPY . .` before installing, which breaks caching.
- `.env` baked into the image.
- Tests that pass locally but need local services in CI.

**3 interview one-liners**

- *Why npm ci?* Reproducible install from the lock file.
- *Why non-root?* Limits damage if the process is compromised.
- *Image vs container?* Template versus running instance.

---

**Track:** Senior · **Level:** CORE. Docker is **not installed** on the machine this lesson was prepared on: the file checks below were run, but no image was built and no pipeline executed.

## Mental model

A container is a **sealed lunchbox**: the same food wherever you open it. CI is a colleague who opens a fresh box and tries it after every change.

## Dockerfile (not run here)

```text
FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["node", "src/index.js"]
```

## Workflow (not run here)

```yaml
name: test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm test
```

## Layer caching

```text
change source only -> npm ci layer reused -> fast build
```

## Common mistakes

- - Using `latest` tags.
- - Installing dev dependencies in the runtime image.
- - No `.dockerignore`.
- - Secrets in the workflow file.
- - Ignoring red pipelines.

## Interview questions

**1. How do you make a small, secure Node image?**
A slim pinned base, multi-stage builds if compiling, production dependencies only, non-root user, ignore files, and regular updates.

**2. What is layer caching?**
Unchanged instructions are reused, so order steps from least to most frequently changing.

**3. How handle secrets in CI?**
The platform's secret store, never the repository or logs.

**4. Why handle SIGTERM in a container?**
So the app can finish requests and close connections on shutdown.

**5. CI vs CD?**
Integrating and testing every change versus automatically releasing it.
