# Testing strategies

## 5-minute revision card

**Key rules**

- Test what the user can observe.
- Query by role and name first.
- Fake the network and clock, not your own components.
- Await the UI instead of sleeping.
- A test must be able to fail.

**3 gotchas**

- getBy throws, queryBy returns null, findBy waits.
- Fake timers that are never restored leak into other tests.
- Asserting on implementation details breaks on refactors.

**3 interview one-liners**

- *Which level mostly?* Integration tests of features.
- *Why role queries?* They mirror how users and assistive technology find things.
- *Flaky cause number one?* Timing assumptions.

---

**Track:** Senior · **Level:** CORE.

## Mental model

Tests are **safety nets at different heights**: many fine, cheap ones near the floor, strong ones across features, and a few across the whole building.

## Levels

```text
unit         pure logic                fast, many
integration  components working together   most of the value
end to end   real browser and server       few, critical paths
```

Static types and lint catch mistakes before any test runs.

## A dependency you can fake

```jsx
import { useState } from 'react';
export function Greeting({ load }) {
  const [name, setName] = useState('');
  return <><button onClick={async () => setName(await load())}>Load</button>{name && <p>Hello {name}</p>}</>;
}
```

## Test shape

```text
arrange -> act as a user -> assert what is visible
```

## A tiny spy, to demystify

```js
const spy = () => { const f = (...a) => { f.calls.push(a); }; f.calls = []; return f; };
const s = spy(); s(1); s(2, 3);
console.log(s.calls.length, JSON.stringify(s.calls));   // -> 2 [[1],[2,3]]
```

## Common mistakes

- - Snapshots nobody reads.
- - Testing internal state.
- - Arbitrary timeouts.
- - Shared data between tests.
- - Chasing a coverage number.

## Interview questions

**1. What do you test in a React app?**
Mostly user-visible behaviour of features, with unit tests for dense logic and a few end-to-end paths.

**2. How do you handle network calls in tests?**
Replace the boundary with a fake or request interception and cover success, failure and slow cases.

**3. What causes flaky tests?**
Timing assumptions, shared state, real network and order dependence.

**4. When are snapshots useful?**
Small, stable output that reviewers will actually read.

**5. Is full coverage a goal?**
No. Coverage shows untested code, not the quality of assertions.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const results = [];
const test = (name, fn) => { try { fn(); results.push('pass'); } catch { results.push('fail'); } };
test('no assertion', () => { const x = 1 + 1; });
test('wrong', () => { if (2 + 2 !== 5) throw new Error(); });
console.log(results.join(' '));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
pass fail
```

A test without assertions passes whatever the code does, so it proves nothing.
