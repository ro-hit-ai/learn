# Event emitter

## 5-minute revision card

**Key rules**

- Listeners run synchronously in registration order.
- Iterate over a copy while emitting.
- `once` must be removable by the original function.
- Return an unsubscribe function.
- Decide what a throwing listener does.

**3 gotchas**

- Removing during iteration skips the next listener.
- A `once` wrapper hides the original from `off`.
- Event names like `toString` collide in plain objects.

**3 interview one-liners**

- *Which pattern is this?* Publish and subscribe, or observer.
- *Why Map?* Safe keys and easy deletion.
- *What does emit return?* Often whether anyone listened.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **mailing list**. Subscribing adds your address, publishing sends to everyone on the list **as it stood** when the message was sent.

## The mutation trap

```js
const list = ['a', 'b', 'c'];
const seen = [];
for (let i = 0; i < list.length; i++) {
  seen.push(list[i]);
  if (list[i] === 'a') list.splice(0, 1);
}
console.log(seen.join());   // -> a,c
```

`b` was skipped. Emit over `[...list]`.

## once

Wrap the function, remember the original on the wrapper, and let `off(name, original)` match either.

## Async listeners

`emit` does not await. Offer `emitAsync` or `emitSerial` when order or completion matters, and decide whether errors stop the chain.

## Common mistakes

- - Plain object registries with inherited keys.
- - Not copying before iterating.
- - Leaking listeners by never unsubscribing.
- - Letting one error silently stop the rest without deciding to.
- - Assuming async listeners are awaited.

## Interview questions

**1. Implement an event emitter.**
A Map from event name to listeners, with on returning an unsubscriber, off removing, emit iterating a snapshot, and once wrapping and self-removing.

**2. What if a listener subscribes another during emit?**
With a snapshot it receives only later events.

**3. How should errors be handled?**
Either let them propagate, or catch each, continue, and report, as long as it is documented.

**4. How can emitters leak memory?**
Long-lived emitters holding listeners whose closures reference large objects.

**5. Observer vs pub/sub?**
Observers register directly with the subject; pub/sub usually goes through a broker that decouples both sides.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const t = new EventTarget();
const a = () => console.log('a');
t.addEventListener('x', a);
t.addEventListener('x', a);
t.addEventListener('x', () => console.log('b'), { once: true });
t.dispatchEvent(new Event('x'));
console.log('--');
t.dispatchEvent(new Event('x'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
a
b
--
a
```

`EventTarget` ignores a duplicate registration of the same function, and the `once` listener removes itself after the first dispatch.
