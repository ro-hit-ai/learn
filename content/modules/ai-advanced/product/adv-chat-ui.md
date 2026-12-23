# A chat interface in React: streaming, stop, errors, sources

## 5-minute revision card

**Key rules**

- A reply is always in **one** of these states: `streaming`, `done`, `stopped`, `error`. Store the state, not four separate booleans.
- The network cuts where it likes. Collect text in a buffer, and use only complete events.
- **Stop** must really stop: `AbortController` ends the request, and your server ends the model call.
- Never throw away text that has already arrived. Half an answer with a note is better than an empty box.
- Text from the model is untrusted. Show it as text or through a safe Markdown component, never with `dangerouslySetInnerHTML`.

**3 gotchas**

- A late piece of an old answer lands in the new one, because the old request was never stopped.
- The page jumps to the bottom while somebody is reading further up.
- A screen reader reads each word separately, thirty times a second.

**3 interview one-liners**

- *Why not `EventSource`?* It can only send GET. For a chat you use `fetch` and read `response.body`.
- *What does the user see first?* That something is happening, in under a second. Then the text.
- *What belongs under an answer?* The sources, copy, try again, and a way to a person.

---

**Track:** AI Engineer · **Advanced AI engineering (optional)**.

## Mental model

A **live subtitle**. The words come in pieces, sometimes two at once, sometimes nothing for a second. If the line breaks, what was already said stays on the screen, with "connection lost". And when you switch to another channel, the old subtitles must stop at once, or they run across the new film.

This lesson uses React, from the Web track. If you haven't learned React, read it once without the exercise. You'll still know what to ask of a frontend colleague.

## The states

```text
            send                 last piece
   (empty) ------> streaming ----------------> done
                     |   |
          Stop pressed   network or server error
                     v   v
                stopped  error ---- Try again ---> streaming
```

With separate booleans (`isLoading`, `hasError`, `isStopped`) there are eight combinations, and four of them make no sense. With one `status` field these can't happen.

## Reading the stream

You know the format from "Streaming": events, separated by an empty line. The network doesn't know your events. It may deliver one and a half of them, then the rest.

```js
// stream.js: an async generator that yields text pieces from a POST endpoint.
export async function* ask(question, signal) {
  const response = await fetch('/ask/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
    signal,                                              // the Stop button ends the request here
  });
  if (!response.ok) throw new Error(`Server says ${response.status}`);

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) throw new Error('The connection ended early');   // we never saw [DONE]
    buffer += value;
    const events = buffer.split('\n\n');
    buffer = events.pop();                               // the last part may be incomplete: keep it
    for (const event of events) {
      const data = event.split('\n').find((l) => l.startsWith('data: '))?.slice(6);
      if (event.startsWith('event: error')) throw new Error('The answer was interrupted');
      if (data === '[DONE]') return;
      if (data) yield JSON.parse(data).delta;
    }
  }
}
```

- **`TextDecoderStream`** also takes care of letters that need several bytes. An "ä" can be cut in the middle too.
- **`events.pop()`** is the most important line. Without it, `JSON.parse` fails now and then, and never on your own fast laptop.
- **The end without `[DONE]` is an error.** Otherwise a broken connection looks like a finished answer.

(Not run in this course's checks: it needs the FastAPI server from "Streaming". The exercise below uses a fake `ask` with the same shape.)

## The component

```jsx
const controller = useRef(null);

async function send(question) {
  controller.current?.abort();                           // an old answer must not write into the new one
  const mine = (controller.current = new AbortController());
  const update = (change) => {
    if (controller.current === mine) setReply((r) => ({ ...r, ...change(r) }));
  };
  setReply({ question, text: '', status: 'streaming' });
  try {
    for await (const piece of ask(question, mine.signal)) {
      if (mine.signal.aborted) break;
      update((r) => ({ text: r.text + piece }));
    }
    update(() => ({ status: mine.signal.aborted ? 'stopped' : 'done' }));
  } catch {
    update(() => ({ status: mine.signal.aborted ? 'stopped' : 'error' }));
  }
}

useEffect(() => () => controller.current?.abort(), []);  // the page was left: stop, don't pay for the rest
```

- **`update` checks that it's still the current answer.** That's the protection against late pieces.
- **An abort is no error.** `fetch` throws in both cases, so ask the signal which one it was.
- **`text` is never emptied** when something fails.

Does Stop save money? Only if your server notices that the browser has gone, and ends the call to the model. Test that once, with the log of the server next to you.

## Small things that make it good

- **Scrolling:** follow the text only if the person was already at the bottom. Otherwise show a button, "New text below".
- **Screen readers:** put `role="status"` on a short line ("Writing...", "Answer complete"), and not on the growing text.
- **Keyboard:** Enter sends, Shift+Enter makes a new line. After sending, the focus stays in the field.
- **Sources:** show the title, and link only to ids from **your** list. A link that the model wrote itself may lead anywhere.
- **Images in Markdown:** switch them off, or allow only your own addresses. A picture with a strange address can carry data out, without a click.
- **Many pieces:** collect them and draw at most every 50 ms. Otherwise the page slows down with each long answer.

## Say what's happening

| Moment | Weak | Better |
|---|---|---|
| waiting | a spinner | "Searching the help pages..." |
| stopped | the text disappears | the text stays, "Stopped." |
| error | "Error 500" | "The connection was lost. Your question is saved." and *Try again* |
| limit reached | "Too many requests" | "You've reached today's limit. It starts again at midnight." |

## Common mistakes

- Testing only on your own machine. Set the browser to "Slow 3G", and pull the plug in the middle.
- Two clicks on *Send* start two answers. Disable the button while streaming, or stop the old one.
- The key of the provider in the frontend. Everybody can read it there. The browser talks only to **your** server.
- Saving a chat only when the answer is complete. Then all broken ones are missing, just when you want to look at them.

## Interview questions

**1. How do you stream an answer into a React app?**
`fetch` with a POST, read `response.body` piece by piece, collect in a buffer, split at the empty lines, and add each complete delta to the state.

**2. How does the Stop button work?**
An `AbortController` ends the request. The server notices the closed connection and stops the model call. The text so far stays, marked as stopped.

**3. The user sends a new question while the old answer is still running. What happens?**
The old request is aborted, and late pieces are ignored, because each update checks whether it belongs to the current request.

**4. Which security problems are there in the frontend?**
HTML from the model, links and pictures with addresses from the model, and keys in the code. So: safe rendering, a list of allowed addresses, and keys only on the server.

**5. How do you test it?**
With a fake generator: normal, slow, broken in the middle, and stopped. No network and no model.

## Predict the output

```js
let buffer = '';
for (const chunk of ['data: a\n\nda', 'ta: b\n', '\ndata: c']) {
  buffer += chunk;
  const events = buffer.split('\n\n');
  buffer = events.pop();
  console.log(events.length, JSON.stringify(buffer));
}
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 "da"
0 "data: b\n"
1 "data: c"
```

The second chunk ends in the middle of the empty line, so there's no complete event yet. Event `c` stays in the buffer: whether it's complete, nobody can know before the next empty line.
