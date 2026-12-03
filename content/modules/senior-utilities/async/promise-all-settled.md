# Promise.allSettled

## 5-minute revision card

**Key rules**

- It never rejects because of an item.
- Each result is `{status, value}` or `{status, reason}`.
- Order matches input.
- It waits for every item.

**3 gotchas**

- Checking `result.value` without checking status.
- Silently ignoring failures.
- Expecting early exit.

**3 interview one-liners**

- *Status strings?* "fulfilled" and "rejected".
- *When choose it?* When partial success is useful.
- *Build it from all?* Map each item to a promise that never rejects, then all.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **delivery report**: every parcel gets a line, delivered or failed, and the report is sent only when all have an answer.

## Shape

```js
Promise.allSettled([Promise.resolve(1), Promise.reject(new Error('x'))]).then((r) => {
  console.log(r[0].status, r[0].value);
  console.log(r[1].status, r[1].reason.message);
});
// output:
//   fulfilled 1
//   rejected x
```

## Construction

Each item becomes `Promise.resolve(item).then(ok, fail)` where both return a description, so nothing can reject.

## Common mistakes

- - Using `catch` that rethrows.
- - Losing reasons.
- - Wrong property names.
- - Treating the result as values.
- - Using it where one failure should abort.

## Interview questions

**1. Implement allSettled.**
Wrap every item so success and failure both fulfil with a status object, then wait for all of them.

**2. How differ from all?**
It never short-circuits and always describes each outcome.

**3. How report partial failure to users?**
Render what succeeded, show errors for the rest and offer retry.

**4. What is an AggregateError?**
An error carrying several errors, used by Promise.any.

**5. Memory concern with large lists?**
All results are retained; process in batches with a limiter.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
Promise.allSettled([1, Promise.reject(2)]).then((r) => console.log(JSON.stringify(r)));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
[{"status":"fulfilled","value":1},{"status":"rejected","reason":2}]
```

Plain values count as fulfilled; the property is `value` for success and `reason` for failure.
