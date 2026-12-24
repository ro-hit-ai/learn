# Two avatars in conversation

## 5-minute revision card

**Key rules**

- A conversation is a **script**: one line per turn, starting with who says it (`Him:`, `Her:`, or a name). The parser **forgives**: own names, lines without a name, empty lines.
- Errors name the **line** and what to do ("Line 3: only two people can talk").
- Turns play **in order**, each in its **own voice** (a male and a female voice), with the same lip sync as one avatar. The next line's voice is made while the current line is being said.
- The **listener looks at the speaker**; the speaker turns only part of the way (0.4), so the camera still sees both faces.
- Limits keep it cheap: at most 30 turns, 1,000 characters a line (one speech request each).

**3 gotchas**

- Mapping "Priya:" to the man because she came first, when "Him:" appears later. Look at the whole script first.
- Turning the speaker fully to the listener: the camera sees the back of a head.
- Waiting for each voice only when its turn comes: a gap between every line.

**3 interview one-liners**

- *How do you make a parser user-friendly?* Accept the common variations, keep going after an error, and report errors with line numbers.
- *How do you avoid gaps between turns?* Prefetch: start producing turn n+1 while turn n plays.
- *How do you turn a figure to face a point?* `atan2(dx, dz)` about the vertical axis for a figure facing +z.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **radio play**. The script says who speaks each line; two actors read them in turn with their own voices. While one speaks, the other listens and looks at them, and the next actor already has their page open.

## How THREE-DIMENSION does it

PR #27 (23 Dec, branch `conversation`): `b40b790` "two avatars taking turns to say a script, each in their own voice, looking at each other", then `b9c34f7` (look at the other one from the avatars' places; a closer pair view) and `00462da` (the speaker turns less to the listener, so more of both faces shows).

```text
frontend/src/conversation/script.js   parseScript, SAMPLE_SCRIPT, MALE_NAMES, FEMALE_NAMES, MAX_TURNS = 30
frontend/src/conversation/pair.js     the second avatar on the stage, side by side; the 'pair' camera view (stage.js)
frontend/src/conversation/voices.js   one voice for each body
frontend/src/conversation/player.js   plays the turns: speech for line n+1 made during line n, lip sync per avatar, look-at
frontend/test/conversation.test.js, tools and .github/workflows/render-conversation.yml   pictures of him talking, then her
```

The careful bit of the parser, from `script.js`:

```js
const taken = new Set(lines.map((raw) => aliasOf(tagOf(raw)?.[1].trim().toLowerCase())).filter(Boolean)); // "Him:" anywhere keeps the man for him
```

It also refuses to read `see https://...` as a name ("https" before a colon), with `!m[2].startsWith('//')`.

Later features build on this: recordings take both voices (PR #36), live rooms turn the heads to whoever talks (PR #34), and the **Presenter** (PR #44) has an avatar explain slides beside it.

## Worked example: names

```text
Priya: Hello.         "Priya" unknown; "Him" appears later, so the man is taken -> Priya is the woman
Him: Hi Priya.        the man
Nice to see you.      no name: the other one than the line before -> the woman
```

## Common mistakes

- Throwing on the first bad line. Skip it, note it, play the rest.
- Losing the line numbers when you skip empty lines.
- Rendering both avatars' lips from one envelope. Each turn has its own speech track and its own lip sync.
- Letting the listener freeze. Breathing, blinks and small nods keep them alive.

## Interview questions

**1. How would you design a format for people to type dialogue?**
One line per turn with a speaker prefix, defaults for missing prefixes, aliases for common words, and clear errors with line numbers.

**2. How would you schedule speech for many turns?**
A queue: request audio for the next turn as soon as the current one starts playing; play strictly in order; cancel requests that are no longer needed (Stop).

**3. Why scale the speaker's turn?**
A camera in front sees more of a face that turns only partly; the listener's full turn still reads as "listening to them".

**4. How do you test a conversation without a browser?**
Parse scripts and check turns; run the player with a fake clock and fake speech; check who speaks and where each looks at given times.
