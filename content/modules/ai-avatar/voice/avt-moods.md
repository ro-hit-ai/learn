# Moods and reactions that blend

## 5-minute revision card

**Key rules**

- A **mood** (happy, surprised, angry, thinking) is three things: **face channels** (smile, cheek, browUp, browDown, squint, frown, ...), a small **posture** added to the idle pose, and where the **eyes** go.
- A mood **stays** until another is chosen, and it keeps while the avatar talks and gestures.
- Every mood has a **share** `k` that moves towards 1 when chosen and towards 0 when not, over 0.6 s. Faces and postures are added up by `easeInOut(k)`, so moods **cross-fade**.
- **Reactions** (wave, laugh) are one-off gestures with a face of their own that takes over while they play.
- All of it is **pure logic**: numbers in, numbers out. A separate file maps the channels to the bones and morphs of each body.

**3 gotchas**

- Switching moods by replacing the face at once: a jump that reads as a glitch.
- Big postures. A mood's body change is tiny (0.03 to 0.08 rad) so gestures and talking beats still read on top.
- Channels named after one model's morphs. Name them after what they mean; map them per body.

**3 interview one-liners**

- *How do you blend states?* Keep a weight per state, move it over time, and mix outputs by weight.
- *Why channels instead of morph names?* Two bodies, two sets of bones and morphs; one set of meanings.
- *How do you test animation logic?* Run it with fixed `dt`s and check the numbers; the 3D model is not needed.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **lighting desk** with one slider per mood. Choosing a mood pushes its slider up slowly and pulls the others down at the same speed. The face you see is the sum of all sliders. A reaction is a spotlight that briefly overrides the desk and then hands the stage back.

## How THREE-DIMENSION does it

PR #26 (23 Dec, branch `avatar-moods`): "Moods and reactions: happy, surprised, angry, thinking, wave and laugh, with faces from the face bones", then `e880b90` (a wider smile from bones and the smile morph, a stronger frown, fists for angry, a hand on the belly in the laugh) and `a8874a6`, a test file with "the limits the moods are made to" (`frontend/test/moods.test.js`).

```js
export const MOODS = {
  happy: {
    face: { smile: 0.85, cheek: 0.75, squint: 0.2, browUp: 0.15 },
    gesture: 'mood_happy',     // a little bounce, played once when the mood is chosen
    pose: (t) => ({ spine: [-0.03, 0, 0], neck: [-0.015, 0, 0], head: [-0.04, 0, 0.05 + 0.02 * wander(t, 1.3)], ... }),
  },
  thinking: {
    face: { browUpL: 0.75, browDown: 0.25, side: 0.55, press: 0.3, squint: 0.15 },
    gesture: 'think',          // the hand to the chin
    gaze: [0.06, -0.05],       // up and to the side
    pose: (t) => ({ ... }),
  },
  ...
};
```

The tests check that every mood uses only known joints and face channels, that postures stay small (`< 0.5` rad on every axis), and that speech and gestures still work while a mood is on. Later features reuse the moods: the **AI chat** picks a mood from the model's answer, **live rooms** send the mood to the others (PR #45), and "act it out" (acting.js) adds short feelings per sentence.

## The order of layers in one frame

```text
idle (breathing, sway)
+ mood posture                  added, small
face = mood face
face = mix(face, feeling, w)    only when no mood is chosen
talking head movement           added
gestures, by weight             blended; a reaction's own face mixed in by weight x faceMix
looking at someone              added last, so a talking beat does not turn the head back
```

## Worked example: happy to angry

`fade = 0.6`. Happy has been on for a while (`k.happy = 1`). At `t = 0` you choose angry, and 0.3 s pass:

| | k | eased weight | smile | browDown |
|---|---|---|---|---|
| happy | 0.5 | 0.5 | 0.85 x 0.5 = 0.425 | |
| angry | 0.5 | 0.5 | | 1 x 0.5 = 0.5 |

Half a smile and half a frown for a moment, then only the frown. People do pass through that face.

## Common mistakes

- Applying the mood after the gestures: a wave's friendly face is overwritten.
- One shared weight for "the current mood": you cannot fade one out while another fades in.
- Forgetting reduced motion. THREE-DIMENSION scales the mood's body movement to 0.4 and the gaze to 0.5.
- No limits test. A typo (`1.2` instead of `0.12`) twists the neck; a test that keeps postures small catches it.

## Interview questions

**1. How would you add a new mood?**
Add an entry with face channels, a small pose and maybe a gesture; the mixer and the bodies need no change, and the limits test checks it.

**2. Why is `easeInOut` applied to the share and not to the face values?**
The share is the "how far through the fade" number; easing it gives a soft start and end for every channel at once.

**3. How do moods reach other people in a live room?**
As a small event (`{ type: 'mood', name }`) over the data channel; the other page runs the same mixer, so the face matches.

**4. What makes a smile read as real?**
More than the mouth: cheeks up, a slight squint, a small head tilt. That is why a mood is several channels and a posture, not one morph.
