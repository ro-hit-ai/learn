# Milestone 2: tests

## 5-minute revision card

**Key rules**

- `npm test` runs everything.
- At least ten tests that would catch real bugs.
- Test failure paths.
- Use a disposable database.
- Tests must not depend on order.

**3 gotchas**

- Tests that assert nothing.
- Using your development data.
- Passing only on your machine.

**3 interview one-liners**

- *What to test first?* Permissions, money and data loss.
- *Flaky test?* Fix the cause; do not retry blindly.
- *Why one command?* So CI and people run the same thing.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Tests are **smoke detectors**: put them where fire would hurt most, and check they actually sound.

## Checkpoints

1. API tests: auth, validation, ownership.
2. One component test for the main action.
3. `npm test` at the root.

## Make a test fail first

Break the code once to confirm the test notices.

```js
const total = (xs) => xs.reduce((a, b) => a + b, 0);
console.assert(total([1, 2]) === 3, 'broken');
console.log(total([]));   // -> 0
```

## Common mistakes

- - Only happy paths.
- - Snapshot tests of everything.
- - Shared state between tests.
- - Real network calls.
- - Chasing a coverage number.

## Interview questions

**1. What is your testing strategy?**
Many fast unit tests, integration tests on routes with a throwaway database, a few critical flows end to end.

**2. How do you know a test is useful?**
It fails when the behaviour it protects breaks.

**3. How do you test time or randomness?**
Inject them.

**4. What do you not test?**
Library behaviour and trivial wiring.

**5. How do you keep tests fast?**
Isolate slow dependencies and run what matters often.
