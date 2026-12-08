# Testing across the stack

Different tests catch different mistakes. Aim for confidence, not a number.

## Mental model

Picture a **pyramid**: many small fast unit tests at the base, fewer integration tests in the middle, a handful of slow end-to-end tests at the top that walk through the app like a real user.

## Levels

| Level | Checks | Tool |
|---|---|---|
| Unit | one function or component | Vitest, Jest |
| Integration | route plus database, or component with context | supertest, Testing Library |
| End to end (STRETCH) | whole app in a browser | Playwright |

## Coverage

```bash
npm install -D @vitest/coverage-v8   # once
npx vitest run --coverage
npx jest --coverage
```

*CMD does not treat `#` as a comment: type only the part before it.*

Coverage shows what **never ran**, not whether assertions are meaningful.

## Regression tests

When you fix a bug, first write a test that fails, then fix it.

## CI

```yaml
name: test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npm test
```

## Flaky tests

Fix timing assumptions and shared state; don't just re-run.

## Common mistakes

- Chasing 100% coverage with empty assertions.
- Only end-to-end tests, which are slow and brittle.
- Tests sharing data.
- Ignoring flaky failures.
- No tests run before merging.

## Interview questions

**1. What is the testing pyramid?**
Many unit tests, fewer integration tests, few end-to-end tests.

**2. What does coverage measure?**
Which code executed during tests.

**3. What is a regression test?**
A test that ensures a fixed bug doesn't return.

**4. What is continuous integration?**
Automatically building and testing changes when they are pushed.

**5. What makes a test flaky?**
Dependence on timing, order, network or shared state.

## Key points

- Mix levels.
- Coverage finds gaps.
- Bug first becomes a test.
- Automate in CI.
