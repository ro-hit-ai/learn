# Tell it what you want: plain rules and undo

## 5-minute revision card

**Key rules**

- "Red hair, a leather jacket and dance" is understood by **plain rules**, not a model: it answers at once, **nothing leaves the page**, and it **never does something it did not understand**.
- Split into wishes (at "and" and commas), find the **thing**, then the **action**: take off, colour, put on. Negation ("no", "without", "take off") is checked **first**, so a colour is never put on something you asked to remove.
- Say back what was done ("Red hair", "No hat") and **what was not possible** in words ("I can't change eyes yet").
- **Undo and redo watch** the look: anything that changed it (touch, panels, sliders, words) becomes one step once it has stood still for 0.45 s.

**3 gotchas**

- A colour list that matches inside other words ("tan" in "stand"). Match whole words.
- "Blue eyes and red hair" giving blue hair. Name the things you cannot change, so their colour does not land elsewhere.
- Undo that records every slider event: 40 steps for one drag.

**3 interview one-liners**

- *Rules or an LLM for commands?* Rules for a small, known vocabulary: instant, private, predictable. A model when the language is open-ended.
- *How do you handle negation?* Detect it per clause before anything else, and test sentences that once went wrong.
- *Why watch for undo instead of recording commands?* Every way of changing the look gets undo, including ones added later.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **good shop assistant**. "A blue cap and no glasses": they hand you a blue cap, take the glasses away, and if you ask for blue eyes they say "I can't do eyes", rather than guessing. And they remember how you looked before, so "go back" always works.

## How THREE-DIMENSION does it

The **Living stage** (PR #40, 24 Dec): touch a part of the avatar to change it, with quick choices and pictures of the clothes. Then the **Tell it** branch (merged as `eb450b3` and `de204e7`): `f24f91f` "the words the avatar understands, and undo for its look", `ea98c07` "the line on the stage, by typing or voice, and undo and redo for every change", `57c6dc9` "no wish is turned round (take it off, not, questions, no commas), and what is not possible is said".

```text
frontend/src/living/understand.js   COLOURS, HAIR_COLOURS, SKINS, THINGS, NOT_HERE; understand(text, state) -> { spec, look, mood, plays, words, problems }
frontend/src/living/history.js      createHistory({ read, write }): watches, settles after CALM = 0.45 s, keeps MOST = 60 steps
frontend/src/living/ask.js          the line on the stage: typing, or the microphone
frontend/test/understand.test.js    sentences, including the ones that once went wrong
```

From `understand.js`, the reason the rules exist:

```js
// "Red hair, a leather jacket and dance": turns what the person types or says into changes. Plain rules, no model: it answers at once,
// nothing leaves the page, and it never does something it did not understand. Pure logic (no page), so the tests can talk to it.
/** Things people ask for that are not here. They are named, so their colour does not go to something else ("blue eyes and red hair"). */
const NOT_HERE = ['dress', 'gown', 'saree', 'sari', 'lehenga', 'shorts', ..., 'eyes', 'eye', 'eyebrows', ...];
```

The **AI chat** (previous lessons) and Tell it work together: in the chat, "make my hair red" is caught by `understand` first (instant, exact), and anything else goes to the model.

## The order of the checks

```text
for each clause:
  thing?        no  -> a NOT_HERE word? "I can't change X yet."  else "I didn't understand ..."
  off word?     yes -> take it off (or "I can't take off the shirt")
  colour word?  yes -> colour it (put it on first if it is worn)
  wearable?     yes -> put it on
  otherwise          "What should I change about the hair?"
```

## Worked example: undo that watches

```text
t=0.00  look {hair: brown}      first call: now = brown
t=1.00  slider moves 20 times   seen changes each frame, timer restarts
t=2.00  still 0.45 s at x=20    settle: back = [brown...], now = x=20      one step
undo()  -> brown                now = seen = brown, forth = [x=20]
next frames show brown          same as now and seen: nothing new
```

## Common mistakes

- Running the rules on the whole sentence instead of per clause: "no hat and red hair" removes the hair colour.
- Throwing away the problems. A person who hears nothing back thinks the app is broken.
- Undo that only covers the panel it was built for.
- Comparing states by reference only: a new object with the same values looks like a change.

## Interview questions

**1. When would you not use an LLM?**
When the inputs are a small known set, the answer must be instant and exact, or the data must not leave the device. Use a model as a fallback for the rest.

**2. How would you test a command parser?**
A table of sentences and expected changes, including negations, unknown things, mixed clauses and every bug report turned into a test.

**3. How does the Memento pattern apply to undo?**
Store snapshots of state (not commands); undo restores the previous snapshot. Watching for settled changes decides when a snapshot is taken.

**4. Why cap the undo list?**
Memory: snapshots can be large. 60 steps is far more than anyone uses.
