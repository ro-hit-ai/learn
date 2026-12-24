# The avatar as the menu, and as a presenter

## 5-minute revision card

**Key rules**

- Let people touch **the thing itself**. "Click the hair" needs no explanation, a menu with 40 entries does.
- A tap and a drag begin the same way. Tell them apart by **distance and time**.
- Measure the reach in **metres on the avatar**, not in pixels. Then it feels the same near and far.
- The **nearest surface** wins, not the nearest point on the screen.
- A text format for people **forgives**: a missing line is filled in, not an error.

**3 gotchas**

- The shirt behind the arm wins, because its point is closer to the pointer.
- Searching all triangles at every mouse move. A few thousand points, 12 times a second, are enough.
- A menu that only works with a mouse. Keyboard and screen readers need the same choices.

**3 interview one-liners**

- *What is picking in 3D?* Finding out which object is under the pointer, by a ray or by points placed on the surface.
- *How do you tell a tap from a drag?* Few pixels and short: a tap. Otherwise the view turns.
- *Why a text format and not a form?* One box, quick to write, copy and store. It needs a forgiving reader.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

In a **shop window** you point at the jacket. You don't say "aisle 4, shelf 2". And a good **presenter** needs only your notes: a heading, a few points, and what you want to say.

## How THREE-DIMENSION does it

**Part 1, the living stage** (PR #40):

```text
frontend/src/living/parts.js   which part a point belongs to, spread(), nearest()      no graphics needed: easy to test
frontend/src/living/touch.js   reads the points from the avatar, tap or drag, the light on the edge
frontend/src/living/fan.js     the choices as pictures on an arc
```

1. Points are spread **evenly over the surface**: 1,500 on the body, 350 on the head, 400 on the hair.
2. Each point knows its part: hair, face, skin, top, trousers or shoes.
3. When the pointer moves, `nearest` looks for the winner, at most 12 times a second.

**Part 2, the presenter** (PR #44): one text box holds the whole talk.

```text
# Our new shop              the title
- Open every day            a point, which appears as it's spoken about
[picture: shop.jpg]         a picture
We open on Monday.          what the avatar says

(an empty line begins the next slide)
```

Without a spoken line, the avatar reads out the title and the points.

## Why it works this way: depth counts

The arm is in front of the shirt. The pointer is on the arm, but a point of the shirt happens to be nearer:

```js
const perMetre = (depth) => 800 / depth;                    // pixels per metre
const points = [
  { part: 'shirt', pixels: 2, depth: 2.1 },
  { part: 'arm', pixels: 9, depth: 1.8 },
];
for (const p of points) {
  const off = p.pixels / perMetre(p.depth);
  console.log(p.part.padEnd(5), 'off', (off * 100).toFixed(1), 'cm, score', (p.depth + 1.5 * off).toFixed(3));
}
```

```text
shirt off 0.5 cm, score 2.108
arm   off 2.0 cm, score 1.830
```

The lowest score wins, so it's the arm. Being 30 cm nearer to the camera counts for more than 1.5 cm of distance to the pointer.

## What went wrong on the way

- **Points were unevenly spread at first.** One per corner of the model means many on the face and few on the trousers. `da377bb` spreads them by area.
- **Thin hair lost against the head under it** (`9af34ba`). It got a small advantage.
- **Joining two branches lost 47 lines** of the speech panel, and the page didn't load any more. `eb2fc38` brought them back. Git had joined the text without a complaint, but the program was broken.

After every merge: run the tests, **and open the page once.**

## Common mistakes

- Lighting up a part while its colour is being chosen. Then nobody sees the real colour. Here the light goes off.
- Opening a menu when someone only wanted to turn the avatar.
- Stopping at the first line that doesn't fit. Take it as spoken text.
- Losing what was typed when a slide has no title.

## Interview questions

**1. Ray or points: how would you do the picking?**
A ray against the triangles is exact, but expensive for a body that moves with bones and shape changes. Points are cheap and forgive a finger that isn't exact. For large, clear parts that's the better choice.

**2. How do you make a 3D menu accessible?**
Offer the same choices in a normal list with buttons. Here that's "All choices", which opens the drawer at the right place.

**3. How would you add a new line type to the slide format?**
Something that isn't already ordinary text, with a test for old talks: they have to read exactly as before.

**4. How do you time the points with the voice?**
From the share of the text that's been spoken, a little early. Exact word times would be better if the voice engine reports them.
