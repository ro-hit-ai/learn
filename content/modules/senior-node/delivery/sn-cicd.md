# CI/CD pipelines

## 5-minute revision card

**Key rules**

- Every change runs the same checks.
- Build once and promote the artifact.
- Keep the pipeline fast.
- Give secrets the least scope.
- Have a tested rollback.

**3 gotchas**

- Workflows from forks must not receive secrets.
- Unpinned third-party actions can change under you.
- Database migrations make rollback harder.

**3 interview one-liners**

- *CI vs CD?* Integrate and verify constantly; deliver or deploy automatically.
- *Canary?* Release to a small share first.
- *Blue-green?* Switch traffic between two environments.

---

**Track:** Senior · **Level:** CORE. No workflow was run on a CI service; the lab models how jobs depend on each other.

## Mental model

An **assembly line with inspection gates**: a part that fails a gate never reaches the lorry.

## Stages

```text
lint ─┐
      ├─> build ─> deploy staging ─> smoke test ─> deploy production
test ─┘
```

## A workflow

```yaml
name: ci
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

## Exit codes decide

```js
const { spawnSync } = require('node:child_process');
console.log(spawnSync(process.execPath, ['-e', 'process.exit(1)']).status);   // -> 1
```

A step fails when its command exits with a non-zero code, whatever it printed.

## Common mistakes

- - Reading "tests passed" instead of the exit code.
- - Rebuilding per environment.
- - Flaky tests ignored.
- - Long-lived cloud keys.
- - No rollback rehearsal.

## Interview questions

**1. What belongs in CI?**
Install from lockfile, lint, tests, build and security checks on every change.

**2. Delivery versus deployment?**
Always releasable with a manual step, versus every passing change released automatically.

**3. How roll back?**
Redeploy the previous artifact; keep migrations compatible.

**4. How speed up pipelines?**
Caching, parallel jobs, running affected tests and fixing slow ones.

**5. How protect secrets?**
Scoped environment secrets, short-lived identity and review of workflows.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const jobs = { lint: true, test: false };
const deploy = Object.values(jobs).every(Boolean) ? 'deploy' : 'skip';
console.log(deploy, Object.keys({}).every(Boolean));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
skip true
```

One failure blocks the deploy. Note that `every` on nothing is true: a pipeline with no checks would deploy.
