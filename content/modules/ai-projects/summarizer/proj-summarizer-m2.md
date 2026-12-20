# P1 milestone 2: long files, streaming and the cost

## 5-minute revision card

**Key rules**

- Too long for one request: cut, summarise the parts, then summarise the notes (**map-reduce**).
- Cut at paragraphs first, then at sentences. A hard cut is the last choice.
- A loop that calls a model needs a reason to stop.
- Stream the last step only. Nobody wants to read the notes of part 3.
- Count every call, also the one that the user broke off.

**3 gotchas**

- Details get lost twice: once in the notes, once in the summary.
- "Notes of notes" that don't get shorter. Without a check, that loop runs for ever and costs money.
- Cost shown as 0 because the price is unknown. Say "unknown".

**3 interview one-liners**

- *Map-reduce or one long prompt?* One prompt if it fits: better connections and simpler. Parts if it doesn't fit, or if you want to work in parallel.
- *Why stream?* The total time is the same, but the first words come after a moment and not after ten seconds.
- *How do you know the cost before you run it?* A dry run counts the parts without a call.

---

**Track:** AI Engineer · **Guided projects**.

## Mental model

A **book club with no time**. Each member reads one chapter and writes five points. Then one person reads only the points and tells the story. It works, if each chapter makes sense alone, and if the five points kept what matters.

## What's new

```text
long file -> split_text -> notes for each part -> still too long? again : final summary (streamed)
```

| File | Change |
|---|---|
| `long_text.py` | new: cut, condense, stream |
| `meter.py` | new: calls, tokens, money |
| `cli.py` | replaced: `--max-chars`, `--report`, `--dry-run` |
| `test_long.py` | new: 10 tests |

## Checkpoints

1. 22 tests pass: the 12 from before, with the new `cli.py`, and 10 new ones.
2. `--dry-run` says 3 parts for `year.md` with `--max-chars 2000`, and makes no call.
3. The report shows 4 calls for the same file: 3 parts and 1 summary.

## Stage 1: cut and condense

```python
# long_text.py: cut a long text at good places, summarise the parts, then combine the parts
import re

from summarizer import SummaryError, build_messages, summarize

NOTES = "bullets"                       # the parts become bullet points: short, and easy to combine


def split_text(text: str, max_chars: int) -> list[str]:
    """Whole paragraphs if possible, then whole sentences, and a hard cut only if nothing else is left."""
    pieces = []
    for paragraph in re.split(r"\n\s*\n", text):
        if len(paragraph) <= max_chars:
            pieces.append(("\n\n", paragraph))
            continue
        for n, sentence in enumerate(re.split(r"(?<=[.!?])\s+", paragraph)):
            for start in range(0, len(sentence), max_chars):
                pieces.append(("\n\n" if n == start == 0 else " ", sentence[start:start + max_chars]))
    parts, current = [], ""
    for glue, piece in pieces:
        if current and len(current) + len(glue) + len(piece) > max_chars:
            parts.append(current)
            current = piece
        else:
            current = current + glue + piece if current else piece
    return [*parts, current] if current.strip() else parts


def condense(client, text: str, max_chars: int, progress=lambda done, total: None) -> str:
    """Replace a long text by notes on each part, again and again, until it fits into one request."""
    while len(text) > max_chars:
        parts = split_text(text, max_chars)
        notes = []
        for n, part in enumerate(parts, 1):
            notes.append(summarize(client, part, NOTES))
            progress(n, len(parts))
        shorter = "\n\n".join(notes)
        if len(shorter) > 0.9 * len(text):          # otherwise this loop could go on, and cost money, for ever
            raise SummaryError("the notes don't get shorter. Use a bigger --max-chars")
        text = shorter
    return text


def stream_summary(client, text: str, style: str, system: str, max_tokens: int = 500):
    """The last call, piece by piece."""
    yield from client.stream(build_messages(text, style), system=system, max_tokens=max_tokens)
```

- **`split_text` loses nothing.** One test compares all words before and after. That's the most important test of this milestone: a lost paragraph would never show up in a summary.
- **`glue`** remembers if two pieces were paragraphs or sentences, so the text looks natural when they're joined again.
- **`condense` is a loop**, because the notes of a very long book may still be too long. It stops with an error if a round saves less than 10%.
- **A text that fits isn't touched.** Short files still cost exactly one call.

How long should a part be? Bigger parts keep more connections and need fewer calls. Modern models take far more than 12,000 characters, so try a higher number with your model, and compare the results. The size of the context is the limit, not the goal.

## Stage 2: count

```python
# meter.py: wrap any client and count what it uses
from llm import Reply

# Dollars per million tokens (input, output), checked December 2026. Look up your model before you trust this.
PRICES = {"claude-haiku-5-5": (0.10, 0.50), "gpt-6-luna": (0.10, 0.50), "qwen3:0.6b": (0, 0), "fake-model": (0.10, 0.50)}


def rough_tokens(text: str) -> int:
    return max(1, round(len(text) / 4))


class Meter:
    def __init__(self, inner):
        self.inner, self.calls, self.tokens_in, self.tokens_out = inner, 0, 0, 0
        self.model, self.estimated = getattr(inner, "model", ""), False

    def complete(self, messages, **kwargs) -> Reply:
        reply = self.inner.complete(messages, **kwargs)
        self.calls += 1
        self.model = reply.model
        self.tokens_in += reply.usage.input_tokens
        self.tokens_out += reply.usage.output_tokens
        return reply

    def stream(self, messages, *, system=None, **kwargs):
        """Our small interface streams only text, so these tokens are an estimate (4 characters each)."""
        self.calls += 1
        self.estimated = True
        self.tokens_in += rough_tokens((system or "") + "".join(m["content"] for m in messages))
        shown = ""
        try:
            for chunk in self.inner.stream(messages, system=system, **kwargs):
                shown += chunk
                yield chunk
        finally:                                    # also if the user presses Ctrl+C: those tokens were paid for
            self.tokens_out += rough_tokens(shown)

    def report(self) -> str:
        about = "about " if self.estimated else ""
        line = f"{self.calls} call{'s' * (self.calls != 1)}, {about}{self.tokens_in:,} tokens in, {about}{self.tokens_out:,} out"
        if self.model not in PRICES:
            return f"{line}, price of {self.model or 'this model'} unknown"
        price_in, price_out = PRICES[self.model]
        return f"{line}, {about}${(self.tokens_in * price_in + self.tokens_out * price_out) / 1e6:.6f}"
```

- **It has the same two methods as a client**, so nothing else has to change.
- **`finally` in a generator** also runs when the reader stops early.
- **Honest numbers:** for streamed text our small interface gives no token count, so the report says "about". The SDKs do send the real usage at the end of a stream. Reading it is one of the tasks below.

## Stage 3: the command

```python
# cli.py: milestone 2. python cli.py year.md --style bullets --report
import argparse
import os
import sys

from documents import DocumentError, read_document
from llm import FakeLLM, make_client
from long_text import condense, split_text, stream_summary
from meter import Meter
from summarizer import STYLES, SYSTEM, SummaryError, fake_summary


def choose_client():
    """The fake is the default. A real model is a choice you make in .env."""
    if os.environ.get("LLM_PROVIDER", "fake") == "fake":
        return FakeLLM(fake_summary)
    return make_client()


def note(text: str) -> None:
    print(text, file=sys.stderr, flush=True)


def main(argv: list[str] | None = None, client=None) -> int:
    parser = argparse.ArgumentParser(description="Summarise a text file of any length.")
    parser.add_argument("file", help="a .txt or .md file, or - to read from a pipe")
    parser.add_argument("--style", choices=STYLES, default="short")
    parser.add_argument("--max-chars", type=int, default=12_000, help="longest text for one request (default 12000)")
    parser.add_argument("--report", action="store_true", help="show calls, tokens and cost")
    parser.add_argument("--dry-run", action="store_true", help="show how many parts there are, without any call")
    args = parser.parse_args(argv)
    if args.max_chars < 200:
        parser.error("--max-chars must be 200 or more")
    meter = Meter(client or choose_client())
    try:
        text = read_document(args.file)
        if args.dry_run:
            print(f"{len(text):,} characters, {len(split_text(text, args.max_chars))} part(s)")
            return 0
        text = condense(meter, text, args.max_chars, lambda n, total: note(f"part {n} of {total}"))
        shown = ""
        for chunk in stream_summary(meter, text, args.style, SYSTEM):
            print(chunk, end="", flush=True)
            shown += chunk
        print(flush=True)
        if not shown.strip():
            raise SummaryError("the model sent no text")
    except (DocumentError, SummaryError) as error:
        note(f"error: {error}")
        return 1
    except KeyboardInterrupt:
        note("\nstopped")
        return 130
    finally:
        if args.report and meter.calls:
            note(meter.report())
    return 0


if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    sys.exit(main())
```

Progress and the report go to standard error. `python cli.py year.md > out.txt` still writes only the summary.

```python
# test_long.py: milestone 2
import pytest

from cli import main
from llm import FakeLLM, Reply, Usage
from long_text import condense, split_text
from meter import Meter
from sample import SHORT
from summarizer import SummaryError, fake_summary

LONG = "\n\n".join(f"Week {n} was good. We rented {n} bikes and it was sunny all week long." for n in range(1, 41))


def words(text):
    return text.split()


def test_parts_are_short_enough_and_nothing_is_lost():
    parts = split_text(LONG, 300)
    assert len(parts) > 5 and all(len(p) <= 300 for p in parts)
    assert words(" ".join(parts)) == words(LONG)


def test_paragraphs_stay_whole_when_they_fit():
    assert split_text("one\n\ntwo\n\nthree", 8) == ["one\n\ntwo", "three"]


def test_long_paragraphs_are_cut_at_sentences_and_endless_words_anyway():
    assert split_text("First one. Second one. Third.", 22) == ["First one. Second one.", "Third."]
    assert split_text("x" * 25, 10) == ["x" * 10, "x" * 10, "x" * 5]


def test_a_short_text_needs_no_notes_and_a_long_one_does():
    client = FakeLLM(fake_summary)
    assert condense(client, SHORT, 5000) == SHORT and client.requests == []
    assert len(condense(client, LONG, 600)) <= 600
    assert len(client.requests) >= len(split_text(LONG, 600))


def test_notes_that_do_not_shrink_stop_the_loop():
    client = FakeLLM(lambda request: request["messages"][0]["content"])
    with pytest.raises(SummaryError, match="shorter"):
        condense(client, LONG, 500)
    assert len(client.requests) == len(split_text(LONG, 500))           # one round, not more


def test_the_meter_adds_up_tokens_and_money():
    meter = Meter(FakeLLM([Reply("a", "claude-haiku-5-5", "end", Usage(1000, 200))]))
    meter.complete([]), meter.complete([])
    assert meter.report() == "2 calls, 2,000 tokens in, 400 out, $0.000400"


def test_an_unknown_model_is_not_free():
    meter = Meter(FakeLLM(["a"], model="new-model"))
    meter.complete([])
    assert "unknown" in meter.report()


def test_a_stream_that_is_stopped_is_still_counted():
    meter = Meter(FakeLLM(["one two three four"]))
    stream = meter.stream([{"role": "user", "content": "hi"}])
    next(stream), stream.close()
    assert meter.calls == 1 and meter.tokens_out == 1 and "about" in meter.report()


def test_the_command_streams_the_summary_and_reports_on_stderr(tmp_path, capsys):
    (tmp_path / "year.txt").write_text(LONG, encoding="utf-8")
    assert main([str(tmp_path / "year.txt"), "--max-chars", "600", "--report"], client=FakeLLM(fake_summary)) == 0
    shown = capsys.readouterr()
    assert shown.out.startswith("Week 1 was good.") and "calls" not in shown.out
    assert "part 1 of" in shown.err and "tokens in" in shown.err


def test_a_dry_run_calls_nothing(tmp_path, capsys):
    (tmp_path / "a.txt").write_text(LONG, encoding="utf-8")
    client = FakeLLM()
    assert main([str(tmp_path / "a.txt"), "--max-chars", "600", "--dry-run"], client=client) == 0
    assert client.requests == [] and "part(s)" in capsys.readouterr().out
```

## Worked example

```text
$ python cli.py year.md --max-chars 2000 --dry-run
5,798 characters, 3 part(s)

$ python cli.py year.md --max-chars 2000 --style bullets --report
part 1 of 3
part 2 of 3
part 3 of 3
- In week 1 we rented 107 bikes.
- We repaired 6 bikes.
- In week 28 we rented 296 bikes.
4 calls, about 1,917 tokens in, about 86 out, about $0.000235
```

Look at the result. Forty weeks became three points, and "We repaired 6 bikes" comes from one of the weeks. The fake is simple, but **this mistake is real**: after two rounds nobody can see which week a number belongs to. Two things help: ask for the week in each note, or calculate sums in code and give the model the result.

## Make it yours

Build **two** of these, with the test first:

- Notes in parallel, with at most three calls at the same time (threads or `asyncio`). Keep the order of the parts.
- A cache in a file: the same part with the same style and model isn't paid for twice.
- A prompt for notes that keeps the heading of each part ("Week 12: ...").
- Real token counts for streams, in your own copy of one client class in `llm.py`. Read the SDK's documentation first.

## Common mistakes

- Cutting every 1,000 characters. Sentences break, and numbers lose their unit.
- Starting with parallel calls and meeting the rate limit at once.
- Comparing prices without counting the extra calls for the notes.

## Interview questions

**1. How do you summarise something that's longer than the context window?**
Cut at natural borders, take notes on each part, and summarise the notes, again if needed. Each round loses details, so I keep headings and dates in the notes, and test with facts that must survive.

**2. When would you not use map-reduce?**
When the text fits into one request. Or when the question is about one fact: then search for it, as in RAG, and don't read everything.

**3. What can go wrong in your condense loop?**
Notes that don't get shorter. I compare the lengths after each round and stop with an error. Real clients also have a cap for the number of requests.

**4. Why is the final call streamed and not the others?**
Users read only the last one. The notes must be complete and checked before the next step can use them.

**5. How did you calculate the cost?**
Tokens in and out times the price per million for each. The numbers come from the provider's usage if there is one, and otherwise I mark them as estimates.

## Predict the output

```python
parts, calls = 12, 0
while parts > 1:
    calls += parts                      # one call for each part
    parts = -(-parts // 5)              # the notes of 5 parts fit into one
calls += 1                              # the final summary
print(calls)

def numbers():
    try:
        yield 1
        yield 2
    finally:
        print("counted")

stream = numbers()
print(next(stream))
stream.close()
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
16
1
counted
```

12 parts, then 3, then 1 final call: 16. Closing the generator jumps to `finally`, and the 2 never comes. That's how the meter counts a stream that was broken off.
