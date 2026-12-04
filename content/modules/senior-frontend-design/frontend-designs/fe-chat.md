# Frontend design: chat

## 5-minute revision card

**Key rules**

- One connection, shared by the app.
- Show pending, sent and failed.
- Order by server sequence.
- Reconnect with backoff and resume.
- Auto-scroll only when already at the bottom.

**3 gotchas**

- A socket per conversation component.
- Duplicate bubbles when the echo arrives.
- Yanking a reader down while reading history.

**3 interview one-liners**

- *Client id?* A temporary id matching the echo to the pending bubble.
- *Offline?* Queue in storage and send on reconnect.
- *Screen readers?* A log region announces new messages politely.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **conversation with postcards**: you pin your own card to the board immediately in pencil, and ink it when the post office confirms its number.

## Architecture

```text
ConversationList   MessageList (virtualised, anchored bottom)   Composer
          \               |                                      /
                    chat store (by conversation)
                          |
              connection manager (socket, backoff, queue)  + IndexedDB
```

## Message states

```text
pending --ack--> sent --> delivered --> read
   \--timeout/error--> failed --retry--> pending
```

## Reconciling the echo

```js
function reconcile(list, incoming) {
  const i = list.findIndex((m) => m.clientId === incoming.clientId);
  return i === -1 ? [...list, incoming] : list.map((m, j) => (j === i ? { ...m, ...incoming } : m));
}
const out = reconcile([{ clientId: 'c1', status: 'pending' }], { clientId: 'c1', seq: 4, status: 'sent' });
console.log(out.length, out[0].status);   // -> 1 sent
```

## Scroll rule

```js
const stick = (top, view, height) => height - (top + view) < 40;
console.log(stick(570, 400, 1000), stick(100, 400, 1000));   // -> true false
```

## Safety

Render message text as text. Treat links and previews carefully.

## Common mistakes

- - Sorting by device time.
- - No retry path for failures.
- - Loading whole history at once.
- - Announcing every typing event to screen readers.
- - Injecting message HTML.

## Interview questions

**1. How handle sending while offline?**
Store the message with a client id as pending, persist it, and flush in order after reconnecting.

**2. How avoid duplicates?**
Match echoes by client id and others by message id.

**3. How load older messages without jumping?**
Fetch before the oldest id and adjust scroll by the height added above.

**4. Where does the socket live?**
In a connection module outside components, publishing into the store.

**5. What about multiple tabs?**
Share through a SharedWorker or broadcast channel, or accept one socket per tab and sync state.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const list = [{ seq: 2 }, { seq: undefined, pending: true }, { seq: 1 }];
list.sort((a, b) => (a.seq ?? Infinity) - (b.seq ?? Infinity));
console.log(list.map((m) => m.seq ?? 'p').join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1,2,p
```

Unconfirmed messages sort last until the server gives them a number.
