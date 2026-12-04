# Idempotency and API gateways

## 5-minute revision card

**Key rules**

- Idempotent: repeating has the same effect as once.
- GET, PUT and DELETE should be idempotent; POST needs a key.
- Store key and result atomically.
- Reject a reused key with a different body.
- Keep business logic out of the gateway.

**3 gotchas**

- Retrying a payment after a timeout without a key.
- Checking for the key and then inserting it separately.
- A gateway that every team must edit.

**3 interview one-liners**

- *Why do timeouts matter?* You cannot know whether the work happened.
- *Gateway jobs?* Routing, authentication, limits, TLS, logging.
- *BFF?* A backend tailored to one kind of client.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **lift button**: pressing it five times calls one lift. A **gateway** is the building's single front desk: checks badges and directs visitors, but does not do the departments' work.

## The unknown outcome

```text
client ---- charge ----> server (charges)
client <---X response lost
client ---- charge again? ----> must not charge twice
```

## Key handling

```js
const store = new Map();
function handle(key, body, run) {
  const saved = store.get(key);
  if (saved) return saved.body === body ? saved.result : 'conflict';
  const result = run();
  store.set(key, { body, result });
  return result;
}
let charges = 0;
const run = () => `receipt-${++charges}`;
console.log(handle('k1', '500', run), handle('k1', '500', run));   // -> receipt-1 receipt-1
console.log(handle('k1', '900', run), charges);                    // -> conflict 1
```

In a real system the key is inserted under a unique constraint **before** running, with an in-progress state so concurrent repeats wait or get a clear answer. Keys expire after a documented time.

## Gateway

```text
web ----\
mobile ---> gateway: TLS, auth, rate limit, routing, logs --> services
partners-/
```

A gateway is one more hop and a critical dependency: run several copies and keep it thin.

## Common mistakes

- - Relative updates ("add 5") assumed safe to retry.
- - Keys that live only in memory.
- - Different response for a replay.
- - Services trusting the gateway with no checks at all.
- - Putting workflows in the gateway.

## Interview questions

**1. Make a payment endpoint safe to retry.**
The client sends a unique key; the server records it with a unique constraint, executes once and returns the stored response for repeats.

**2. Idempotent versus safe methods?**
Safe methods do not change state; idempotent ones may change it, but repeating adds nothing.

**3. Why use an API gateway?**
One entry point for cross-cutting concerns and routing, hiding internal layout.

**4. What are the risks?**
A bottleneck, single point of failure and a place where unrelated logic accumulates.

**5. Should services still authorise?**
Yes; the gateway may authenticate, but each service enforces its own permissions.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const set = (s, v) => ({ ...s, qty: v });
const add = (s, v) => ({ ...s, qty: s.qty + v });
let a = { qty: 1 };
console.log(set(set(a, 5), 5).qty);
console.log(add(add(a, 5), 5).qty);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
5
11
```

Setting a value is idempotent; adding is not.
