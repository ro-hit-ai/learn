# Testing strategy for Node services

## 5-minute revision card

**Key rules**

- Build the app with injected dependencies.
- Do not listen on import.
- Test behaviour through the public API.
- Each test creates its own data.
- Run some tests against a real database.

**3 gotchas**

- Shared state makes tests pass only in one order.
- Mocks that drift from reality give false confidence.
- Open handles keep the test process alive.

**3 interview one-liners**

- *App factory?* A function that builds the app from its dependencies.
- *Port 0?* The system picks a free port.
- *Integration test?* Several real parts working together.

---

**Track:** Senior · **Level:** CORE. The lab uses Express 5, as MERN Sprint does.

## Mental model

Build the service like **equipment with plugs**: in production you plug in the database, in tests a bench supply.

## Shape

```text
createApp({ repo, clock })  -> app          (no side effects)
index.js: createApp(real).listen(port)      production
test:     createApp(fake).listen(0)         tests
```

## The built-in runner

```js
import test from 'node:test';
import assert from 'node:assert/strict';
test('adds', () => { assert.equal(1 + 1, 2); console.log('ran'); });
```

## Strict equality

```js
import assert from 'node:assert';
assert.equal(1, '1');
try { assert.strictEqual(1, '1'); } catch (e) { console.log(e.code); }
// output:
//   ERR_ASSERTION
```

Import from `node:assert/strict` to avoid the loose form.

## Real dependencies

Containers or an in-memory server give a real engine; reserve fakes for failures and speed.

## Common mistakes

- - Connecting to the database on import.
- - Tests relying on each other.
- - Only happy paths.
- - Mocking the module under test.
- - Fixed ports.

## Interview questions

**1. How structure a testable Express app?**
A factory receiving dependencies, with listening separated from construction.

**2. Unit versus integration here?**
Pure rules unit tested; routes with validation and persistence integration tested.

**3. Mock or real database?**
Real engine for queries and constraints, fakes for error paths.

**4. How avoid flakiness?**
Isolated data, controlled time, awaiting events and closing resources.

**5. What to test for each endpoint?**
Success, validation failure, authentication and authorisation, and not found.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const store = [];
const test1 = () => { store.push(1); return store.length; };
const test2 = () => store.length;
console.log(test1(), test2(), test1());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 1 2
```

Results depend on what ran before. Create fresh state per test.
