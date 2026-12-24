# Making eyes and skin look real

## 5-minute revision card

**Key rules**

- Realism comes from **what light does**, not from more triangles: shade under the lids, one highlight per lamp, shiny and dull places on the skin.
- A photo brings its **own light** with it. Take the photo's lamp reflection out of the iris first, then let the stage's lamp make a new one that moves.
- Build small detail at its **real size**. Pores are 0.55 to 0.8 mm apart here, and at most 0.08 mm deep.
- **Fade detail out** when it gets smaller than a pixel. Otherwise the skin sparkles as the camera moves away.
- Nothing alive stands still. Breathing, a small sway and short glances count as realism too.

**3 gotchas**

- Two catchlights in one eye: the photo's frozen one and the live one. It looks wrong before anyone can say why.
- Bright eye whites. A real eyeball sits in the shade of its lids.
- A plain sine wave for breathing. It reads as a machine.

**3 interview one-liners**

- *Why take the median and not the average to remove a highlight?* A few very bright samples pull the average up, but not the median.
- *What is aliasing?* Detail finer than the pixels turns into false patterns that flicker when something moves.
- *How do you add detail without texture files?* Compute it in the shader from noise, at a real size, and fade it with distance.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **portrait painter** doesn't paint every eyelash. They paint the shadow the lid throws on the eye, one white dot where the lamp is, and a little shine on the nose. Your brain fills in the rest. Leave out the shadow, and even a perfect drawing stares.

## How THREE-DIMENSION does it

Two commits on 21 December worked on the eyes: `d539815` ("Eyes read as real") and `2150953`, tuned on screen. The skin came in PR #2 (shine and light) and PR #10 (pores and fine lines).

```text
frontend/src/avatar/eyes.js      lidShade, corneaNormal, eyeNoGlint, eyeIris
frontend/src/avatar/surface.js   SKIN_OIL_GLSL (shiny places), SKIN_DETAIL_GLSL (pores, lines, lips), SKIN_LIGHT_GLSL
frontend/src/avatar/gestures.js  breath, wander
frontend/src/avatar/faceAnim.js  createGaze
```

**The eyes, in order:**

1. *Shade of the lids.* `lidShade` darkens the eyeball most under the upper lid, a little in the corners, and slightly above the lower lid.
2. *The old highlight goes.* The code looks at seven places around the pupil at the same distance, and takes the middle brightness. Anything brighter is brought down to it.
3. *One new highlight.* The cornea bulges over the iris, so the stage's lamp is reflected on the iris and not hidden under the lid.
4. *Fibres and a dark ring.* The iris gets fine lines and a darker edge, which a soft photo loses first.

**The skin:** the forehead, nose and chin are oilier, so they're smoother and shine more. Red light travels further inside skin than blue, so the edges of shadows are soft and warm, not grey.

## Why it works this way: median, not average

Seven samples around a brown iris. A lamp covers two of them:

```js
const ring = [0.020, 0.021, 0.020, 0.600, 0.700, 0.022, 0.019];
const average = ring.reduce((a, b) => a + b) / ring.length;
const middle = [...ring].sort((a, b) => a - b)[ring.length >> 1];
console.log('average', average.toFixed(3));
console.log('middle ', middle.toFixed(3));
```

```text
average 0.200
middle  0.021
```

With the average the whole iris would come out about ten times too bright. The middle value doesn't notice the lamp, as long as it covers fewer than half of the samples.

## Worked example: when is a pore worth drawing?

The code compares the size of a pixel with the gap between two pores. Up to 0.22 the detail is drawn fully, from 0.5 on not at all. Two pixels per pore is the least that can show a pattern, and that's exactly 0.5.

```js
const smoothstep = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
for (const mm of [0.05, 0.2, 0.3, 0.6]) {
  console.log(`${mm} mm per pixel: ${(1 - smoothstep(0.22, 0.5, mm / 0.8)).toFixed(2)}`);
}
```

```text
0.05 mm per pixel: 1.00
0.2 mm per pixel: 0.97
0.3 mm per pixel: 0.42
0.6 mm per pixel: 0.00
```

The two lowest values are a close-up, the last one is the whole head. The lost detail isn't thrown away completely: the skin gets slightly less shiny there, as many tiny pits would make it.

## Tried and taken back

PR #2 first added light shining red through the ears (`3807e04`). It's true to life, but the formula ignored the head's own shadow, so the ear on the far side glowed orange. It was removed 12 minutes later (`f918db2`). **An effect that's right in theory still has to be looked at from every side.**

## Common mistakes

- Tuning the eyes with the face covered. Judge them in the whole face, at normal distance.
- Making pores as deep as they look in a macro photo. Then the skin looks like orange peel.
- Checking only the front. Look from the side, from behind and from far away.
- Ignoring *reduced motion*. For people who set it, the sway and the glances stop here, and breathing gets smaller.

## Interview questions

**1. How would you find out why a rendered face looks "dead"?**
Change one thing at a time, and compare pictures from the same camera. Start with the eyes (shade, highlight, gaze), then light and shadow, then skin.

**2. Why fade detail out by pixel size and not by distance?**
Zoom, screen size and resolution change how many pixels a millimetre gets. The ratio covers all of them.

**3. How can you test a shader without a graphics card?**
Keep the same formula as a plain function and test its limits, as `lidShade` does. For the rest, check the text (for example that no texture is used), and look at rendered pictures.

**4. How do you keep random movement testable?**
Pass in the random generator. The tests of `createGaze` use one with a fixed seed.
