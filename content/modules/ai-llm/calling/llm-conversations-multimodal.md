# Conversations and images: history, summaries and multimodal input

## 5-minute revision card

**Key rules**

- The model is stateless. A chat is a **list of messages your app stores** and resends, in order, every turn.
- The list alternates user and assistant turns (tool turns too, lesson 7). Start the kept history on a **user** turn.
- Long chats: **trim** the oldest turns, or **summarise** them into a short note in the system prompt, or both.
- Images go in the **content list** of a user message, next to the text. Anthropic: an `image` block with a
  base64 `source`. OpenAI Responses: an `input_image` item with a data URL. Images cost tokens too.
- Some APIs can store the conversation for you (for example OpenAI `previous_response_id`, which needs
  `store=True`). That's convenient but ties you to one provider and keeps data on their servers.

**3 gotchas**

- Summarising every turn. It costs a call each time and loses detail. Summarise only when over budget.
- Losing the system prompt or the latest user message while trimming.
- Sending a full-resolution photo when a small one would do. Resize, or ask for low detail.

**3 interview one-liners**

- *How does a chatbot "remember"?* The app stores the messages and sends them back every request.
- *How do you handle very long chats?* Trim, summarise older turns, or store them and retrieve only what's relevant.
- *What is a multimodal model?* One that accepts more than text, such as images, PDFs or audio, in the same request.

---

**Track:** AI Engineer · **LLM fundamentals**.

## Mental model

Every request is a **new meeting with someone who has no memory**. To continue yesterday's discussion, you
hand them the minutes. If the minutes get too long, you hand over a **one-page summary** plus the last few
pages in full. Images are **attachments** in the same folder: they cost reading time (tokens) too.

## History is a list you own

```python
history = []
history.append({"role": "user", "content": "My name is Asha."})
history.append({"role": "assistant", "content": "Nice to meet you, Asha."})
history.append({"role": "user", "content": "What's my name?"})
# Send all three. If you send only the last one, the model has no idea.
print(len(history), history[0]["content"])
```

Store history per conversation (in memory for a demo, a database for a product: module G), and decide how
long to keep it, because it often contains personal data (lesson 12).

## Worked example: a chat that stays in budget

`chat.py` reuses `stream_to` from the previous lesson. When the history goes over the budget, it asks the
model for a short summary of the older turns, puts the summary in the system prompt and keeps the last few
turns in full. If that still doesn't fit, it trims.

```python
# chat.py: a terminal chat that keeps the conversation inside a budget.
import sys

from llm import _rough_tokens
from stream import stream_to

SYSTEM = "You are a friendly, concise tutor."


def trim_history(messages: list[dict], budget: int) -> list[dict]:
    """Drop the oldest turns until the rough token count fits. Always keep the latest message."""
    kept = list(messages)
    while len(kept) > 1 and _rough_tokens(kept) > budget:
        kept.pop(0)
        while len(kept) > 1 and kept[0]["role"] != "user":     # never start on an orphan assistant turn
            kept.pop(0)
    return kept


def summarise_old(client, messages: list[dict], keep_last: int = 4) -> tuple[str, list[dict]]:
    """Replace all but the last `keep_last` messages with a short summary written by the model."""
    if len(messages) <= keep_last:
        return "", messages
    old, recent = messages[:-keep_last], messages[-keep_last:]
    while recent and recent[0]["role"] != "user":
        old, recent = old + recent[:1], recent[1:]
    transcript = "\n".join(f"{m['role']}: {m['content']}" for m in old)
    reply = client.complete([{"role": "user", "content": f"<transcript>\n{transcript}\n</transcript>"}],
                            system="Summarise this conversation in at most 3 short bullet points. "
                                   "Keep names, numbers and decisions.", max_tokens=150)
    return reply.text.strip(), recent


def chat(client, lines, out=sys.stdout, budget: int = 2000) -> list[dict]:
    history: list[dict] = []
    summary = ""
    for line in lines:
        history.append({"role": "user", "content": line})
        if _rough_tokens(history) > budget:
            summary, history = summarise_old(client, history)
            history = trim_history(history, budget)         # still too long? drop the oldest
        system = SYSTEM + (f"\n\nEarlier in this conversation:\n{summary}" if summary else "")
        text = stream_to(out, client.stream(history, system=system, max_tokens=300))
        history.append({"role": "assistant", "content": text.strip()})
    return history


if __name__ == "__main__":
    from llm import make_client
    print("Type a message, or an empty line to quit.")
    chat(make_client(), iter(lambda: input("> "), ""))
```

```python
# test_chat.py
import io

from chat import chat, summarise_old, trim_history
from llm import FakeLLM

LONG = "x" * 400                                       # about 100 tokens


def test_history_grows_and_is_resent_each_turn():
    fake = FakeLLM(["Hi there", "Sure"])
    history = chat(fake, ["hello", "help me"], out=io.StringIO())
    assert [m["role"] for m in history] == ["user", "assistant", "user", "assistant"]
    assert len(fake.requests[1]["messages"]) == 3      # the model only knows what we resend


def test_trim_drops_oldest_and_starts_on_a_user_turn():
    msgs = [{"role": "user", "content": LONG}, {"role": "assistant", "content": LONG},
            {"role": "user", "content": LONG}, {"role": "assistant", "content": LONG},
            {"role": "user", "content": "latest"}]
    kept = trim_history(msgs, budget=250)
    assert kept[0]["role"] == "user" and kept[-1]["content"] == "latest"
    assert len(kept) == 3


def test_summarise_keeps_recent_turns_and_asks_for_a_summary():
    fake = FakeLLM(["- user is Asha\n- wants help with Python"])
    msgs = [{"role": r, "content": f"m{i}"} for i, r in enumerate(["user", "assistant"] * 4)]
    summary, recent = summarise_old(fake, msgs, keep_last=4)
    assert summary.startswith("- user is Asha")
    assert [m["content"] for m in recent] == ["m4", "m5", "m6", "m7"]
    assert "user: m0" in fake.requests[0]["messages"][0]["content"]


def test_long_chat_moves_old_turns_into_the_system_prompt():
    fake = FakeLLM(lambda req: "SUMMARY" if req["max_tokens"] == 150 else "ok")
    chat(fake, [LONG, LONG, LONG, "last question"], out=io.StringIO(), budget=250)
    last = fake.requests[-1]
    assert "Earlier in this conversation:\nSUMMARY" in last["system"]
    assert last["messages"][-1]["content"] == "last question"
```

The last test uses a **function** as the fake's script: it answers "SUMMARY" to the summarising request (the
only one with `max_tokens=150`) and "ok" to everything else. That's how you test code that makes different
kinds of calls.

## Images

Most current models accept images. The idea is the same everywhere: a user message whose content is a
**list** of parts, some text, some images. Only the shapes differ:

```python
# vision.py: the same "text + image" question in each provider's message shape.
import base64


def anthropic_image_message(text: str, image: bytes, media_type: str = "image/png") -> dict:
    return {"role": "user", "content": [
        {"type": "image", "source": {"type": "base64", "media_type": media_type,
                                     "data": base64.b64encode(image).decode()}},
        {"type": "text", "text": text},
    ]}


def openai_image_message(text: str, image: bytes, media_type: str = "image/png") -> dict:
    url = f"data:{media_type};base64,{base64.b64encode(image).decode()}"
    return {"role": "user", "content": [
        {"type": "input_text", "text": text},
        {"type": "input_image", "image_url": url, "detail": "low"},     # "low" uses fewer tokens
    ]}
```

```python
# test_vision.py
import base64

from vision import anthropic_image_message, openai_image_message

PNG = b"\x89PNG\r\n\x1a\nfake"


def test_anthropic_shape():
    msg = anthropic_image_message("What is this?", PNG)
    image, text = msg["content"]
    assert image["source"]["media_type"] == "image/png"
    assert base64.b64decode(image["source"]["data"]) == PNG
    assert text == {"type": "text", "text": "What is this?"}


def test_openai_shape():
    msg = openai_image_message("What is this?", PNG, "image/jpeg")
    text, image = msg["content"]
    assert text["type"] == "input_text"
    assert image["image_url"].startswith("data:image/jpeg;base64,")
```

```python
# Not run in this course's checks: needs a key and a real image file.
import anthropic
from openai import OpenAI
from vision import anthropic_image_message, openai_image_message

image = open("receipt.png", "rb").read()
claude = anthropic.Anthropic().messages.create(
    model="claude-haiku-5-5", max_tokens=300, output_config={"effort": "low"},
    messages=[anthropic_image_message("What is the total on this receipt?", image)])
oai = OpenAI().responses.create(
    model="gpt-6-luna", max_output_tokens=300, reasoning={"effort": "low"}, store=False,
    input=[openai_image_message("What is the total on this receipt?", image)])
```

Things to know:

- **Cost**: an image becomes hundreds to a few thousand input tokens depending on its size. Resize large photos first, or use a low-detail setting where offered.
- **Formats**: PNG, JPEG, WebP and GIF are widely supported; check limits on size and count per request.
- **Accuracy**: models read clear text in images well, but small print, handwriting and exact counts are error-prone. Verify numbers that matter.
- Local: some Ollama models accept images (look for "vision" on the model page); `qwen3:0.6b` doesn't.
- **PDFs** work the same way on both main providers: Anthropic takes a `document` block with a base64 source
  (`media_type` `application/pdf`); the Responses API takes an `input_file` item with `file_data` (a data URL) and
  a `filename`. Each page costs tokens for its text and, often, for an image of the page.

## Server-side state

Instead of resending the history, some APIs can keep it: with OpenAI's Responses API you can store a response
(`store=True`) and pass `previous_response_id` next time. It saves sending tokens over the network (you still
pay for them as input), but the data lives on the provider's servers and your code is tied to that provider.
The lab keeps `store=False` and owns its history, which works with every provider and with the fake.

## Common mistakes

- Storing history in a global variable in a web server, so every user shares one conversation.
- Trimming that leaves an assistant or tool turn first, which some APIs reject.
- Keeping chat logs forever by default. Decide a retention period and tell users.
- Summaries that drop the facts that matter (names, numbers, decisions). Say so in the summarising prompt.
- Base64-encoding a 10 MB photo into every turn of the history. Send it once, or refer to an uploaded file.

## Interview questions

**1. Where does conversation state live in an LLM app?**
In the app: a list of messages per conversation, stored in memory or a database and sent with each request.
Some providers offer server-side storage as an option.

**2. Compare trimming and summarising.**
Trimming is free and exact but forgets old turns completely. Summarising keeps the gist but costs a call, can
lose details and can introduce errors. Many apps combine them.

**3. How do you send an image to a model?**
As a part of a user message's content list, base64-encoded or as a URL or uploaded file id, next to the text
question. The block names differ by provider.

**4. What risks come with storing chat history?**
Personal data, retention and deletion obligations, leaking one user's history to another, and prompt
injection text that stays in the history.

**5. How would you test multi-turn logic without a real model?**
A fake with a script (or a function) for replies, then assert on the messages each request contained:
history order, trimming and where the summary went.

## Predict the output

```python
history = [{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"},
           {"role": "user", "content": "c"}, {"role": "assistant", "content": "d"},
           {"role": "user", "content": "e"}]
kept = history[-4:]
while kept and kept[0]["role"] != "user":
    kept = kept[1:]
print([m["content"] for m in kept])
print(kept[0]["role"], len(kept))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['c', 'd', 'e']
user 3
```

The last four messages start with an assistant turn (`b`), so it's dropped. The kept history starts with a
user turn, as the APIs expect.
