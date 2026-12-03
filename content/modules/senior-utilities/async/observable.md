# Observable

## 5-minute revision card

**Key rules**

- An observable is lazy: nothing runs until subscribe.
- It can deliver many values, then error or complete.
- Nothing is delivered after error, complete or unsubscribe.
- Subscribe returns a way to tear down.
- Operators return new observables.

**3 gotchas**

- Forgetting teardown leaks timers.
- Delivering after completion.
- Synchronous emission before subscribe returns.

**3 interview one-liners**

- *Promise vs observable?* One eager value versus many lazy, cancellable values.
- *What is an operator?* A function from observable to observable.
- *What does unsubscribe do?* Stops delivery and runs teardown.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

A **radio station that starts broadcasting when you tune in**. Switching off stops your reception and lets the station unplug equipment kept just for you.

## Minimal shape

```js
const of = (...values) => ({
  subscribe(next) {
    for (const v of values) next(v);
    return () => {};
  },
});
of(1, 2).subscribe((v) => console.log(v));
// output:
//   1
//   2
```

## A safe subscriber

Wrap the observer so that after `complete`, `error` or unsubscribe all calls are ignored, and run the teardown exactly once. Handle the case where completion happens synchronously, before the teardown function has even been returned.

## Operators

`map` subscribes to the source and forwards transformed values, passing errors and completion through and returning the source's teardown.

## Common mistakes

- - Eager execution in the constructor.
- - No guard after completion.
- - Teardown run twice or never.
- - Operators that swallow errors.
- - Subscribing repeatedly by accident, repeating side effects.

## Interview questions

**1. What is an observable?**
A lazy source that can push multiple values to a subscriber, ending with error or completion, and supports cancellation.

**2. How differ from an event emitter?**
Each subscription runs the producer independently and has its own teardown and completion.

**3. What are hot and cold observables?**
Cold ones start a producer per subscriber; hot ones share a running source.

**4. How would you implement map?**
Return a new observable whose subscribe subscribes to the source, applying the function to each value.

**5. When prefer promises?**
For a single asynchronous result.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const source = {
  subscribe(next) {
    console.log('producing');
    next(1);
    return () => console.log('torn down');
  },
};
console.log('created');
const stop = source.subscribe((v) => console.log(v));
stop();
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
created
producing
1
torn down
```

Nothing happens until subscribe; the returned function performs teardown.
