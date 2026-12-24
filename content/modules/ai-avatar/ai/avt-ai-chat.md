# AI chat: a local model answers out loud

## 5-minute revision card

**Key rules**

- The default model runs **on this computer** with **Ollama** (`llama3.2`, about 2 GB, or `llama3.2:1b`, about 1.3 GB). Free, and nothing leaves the computer. A hosted model with your own key is an **opt-in**, and the panel says the conversation then goes to that company.
- Both sit behind one **ChatEngine** interface (`stream`, `complete`, `problem`), plus a fake for tests.
- The system prompt asks for **one mood tag** first (`[happy]`), then **one to three short spoken sentences**: no lists, markdown, emoji or links. The code still cleans the answer, because models do not always obey.
- The answer is **streamed sentence by sentence** (NDJSON), so the avatar starts talking after the first sentence, not after the whole answer.
- **Stop** stops the model, not only the voice. The key is never logged, returned or put in an error.

**3 gotchas**

- Trusting the model to follow the format. Parse leniently (`(Thinking):`, `<laugh>`), and clean anyway.
- Cutting sentences at every full stop: "Dr. Rao" and "Step 2." are not ends.
- Leaving the model running after the page hung up: it keeps the CPU busy for nothing.

**3 interview one-liners**

- *Why stream?* Time to first word matters more than total time in a conversation.
- *Why a mood tag instead of a second model call?* One call, no extra latency; the tag is cheap to parse and easy to ignore if wrong.
- *How do you test LLM code?* A fake engine with scripted answers; real models only by hand.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **simultaneous interpreter**. They do not wait for you to finish the whole speech: as soon as a sentence is complete, they start saying it, while listening to the next. A note at the top of their pad ("[happy]") tells them which tone to use.

## How THREE-DIMENSION does it

PR #29 (`0b88524`, "AI chat: the avatar answers what you type or say, out loud with lip sync and a mood"), then `18a6a6b` ("starts talking with the first sentence, and Stop stops the model") and PR #37 (draw the stage less often while a local model writes, so the model gets the CPU).

```text
backend/app/chat.py      SYSTEM_PROMPT, mood_of, clean_for_speech, parse_reply, build_messages,
                         OllamaEngine / ApiEngine / FakeChatEngine, answer_parts (sentence by sentence)
backend/app/chat_api.py  GET /api/chat/status, POST /api/chat/warm, POST /api/chat/stream (NDJSON), POST /api/chat
frontend/src/chat/       panel.js (typing and the microphone), session.js (say part 1 while part 2's voice is made), listen.js
backend/tests/test_chat.py, test_chat_api.py   all with the fake engine; .github/workflows/chat-tests.yml runs them
```

Some details worth copying:

- Only the **standard library** (`urllib`) talks to Ollama, so no new package was needed.
- `build_messages` keeps the **last 20 turns**, each cut to 1,000 characters, and drops leading assistant turns (the APIs want the person first).
- `KEEP_LOADED = "15m"`: Ollama keeps the model in memory between answers. `/api/chat/warm` sends a one-word request when the panel opens, so the first real answer does not wait for the model to load.
- `problem()` says in plain words what is missing: *"The model llama3.2 is not on this computer yet. Run: ollama pull llama3.2"*.
- `_scrub(text, secret)` removes the key from any error text before it can reach a log or the page.

## The stream

```text
POST /api/chat/stream  {"messages": [...]}
200  application/x-ndjson
{"text": "Hi there, friend!", "mood": "happy", "reaction": null}
{"text": "How are you today?", "mood": null, "reaction": null}
{"done": true, "engine": "local", "model": "llama3.2"}
```

The first part is awaited **before** the response starts, so a model that is not there is still a plain `503` with a message, not a stream that breaks after the headers.

## Worked example: where does the first sentence end?

```text
"Hi! Nice to meet you. How are"
  "Hi! "              end found, but "Hi!" is 3 characters < MIN_PART (12): keep going
  "Hi! Nice to meet you. "  21 characters: a whole sentence, index 22
"Ask Dr. Rao about it tomorrow. Then"
  "Ask Dr. "          NOT_AN_END matches "Dr. ": not an end
  "... tomorrow. "    end at 31
```

"Hi!" on its own sounds clipped; it is said together with what follows.

## Common mistakes

- `json.loads` on the whole stream. NDJSON is one JSON object **per line**.
- No limit on history: a long chat grows every request and slows the model.
- Showing raw model errors. They can contain your prompt; THREE-DIMENSION shows a short, scrubbed message.
- Keys in code or in the repository. `.env` only, and `git check-ignore -v .env` before the first commit.

## Interview questions

**1. How would you make a voice assistant feel fast?**
Stream the model's tokens, cut them into sentences, synthesise and play sentence 1 while sentence 2 is generated; warm the model up when the page opens.

**2. How do you stop generation when the client disconnects?**
Check for disconnection while waiting for the next part, set a stop flag the generator checks between pieces, and close the upstream stream.

**3. Local model or hosted API?**
Local: free, private, works offline, slower and less capable on a laptop. Hosted: better and faster answers, but costs money and sends the conversation away. Make the default the private one and let the person opt in.

**4. Why clean the text even with a strict prompt?**
Small local models break formats; the voice would read out asterisks and links. Defensive parsing is cheaper than a retry.
