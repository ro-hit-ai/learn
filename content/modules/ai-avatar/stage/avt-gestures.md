# Named joints and gestures that fade in and out

## 5-minute revision card

**Key rules**

- The avatar is **16 named joints**: `hips, spine, neck, head`, then shoulder, elbow and wrist on each side, then hip, knee and ankle on each side.
- A **gesture** is data plus a function: `{ duration, fadeIn, fadeOut, pose(t) }`, where `pose(t)` returns rotations (radians) for some joints at time `t`.
- Gestures touch joints **only by name**. The rest of the app talks to one interface (`createAvatar` in `avatar/index.js`). So the body can be swapped without touching a gesture.
- A playing gesture is a **layer** with a weight `k` that goes `in -> hold -> out`. The weight is eased before blending, so starts and ends are soft.
- Every frame starts from the idle pose; layers are blended on top with `lerp`. The one played last wins where two move the same joint.

**3 gotchas**

- Adding rotations from gestures instead of blending: two gestures on the same arm twist it off.
- Fading with a linear weight: movements start and stop with a jolt. Ease the weight.
- A gesture that never ends (no `fadeOut` state): the promise never resolves and the button stays disabled.

**3 interview one-liners**

- *Why named joints?* A stable contract between the animation code and any body: mannequin, stylised or a rigged model.
- *How do you layer animations?* Each has a weight; start from the base pose and interpolate towards each layer's pose by its weight, in order.
- *Why ease the weight?* Zero speed at both ends of the fade; a straight line starts and stops with a visible jolt.

---

**Track:** AI Engineer · **Build a talking 3D avatar**.

## Mental model

A **puppet with 16 strings**, each labelled. A gesture is a sheet of instructions: "at 0.5 s pull *shoulder_r* this far". The puppeteer (the animator) can follow several sheets at once: each sheet's strings are pulled a little at first, fully in the middle, and let go at the end. Change the puppet for a better one with the same labels, and every sheet still works.

## How THREE-DIMENSION does it

Commit `9886a2d` (M0) created `frontend/src/avatar/` with a rule that is still in the project's `CLAUDE.md`: *gestures only touch joints by name, so the stand-in rig can be swapped for a photo-based avatar without rewriting gestures. Do not import gesture code from rig internals or vice versa.*

- `rig.js` builds the stand-in from capsules and exports `JOINT_NAMES`. Every limb hangs along -y from its joint, so a joint's rotation **is** its pose.
- `gestures.js` holds `idle` (breathing and a sway that never repeats exactly, from three sines at unrelated speeds), `wave`, `nod`, `think`, `success` and more.
- `index.js` is the only thing the rest of the app talks to: `createAvatar(rig)` returns `play(name)`, `update(dt)`, `setMood`, `setMouth`, `setLookAt` and so on, documented at the top of the file.

The real `advance`:

```js
function advance(layer, dt) {
  const g = layer.gesture;
  layer.t += dt;
  if (layer.state === 'in') {
    layer.k += dt / g.fadeIn;
    if (layer.k >= 1) { layer.k = 1; layer.state = 'hold'; }
  }
  if ((layer.state === 'in' || layer.state === 'hold') && layer.t >= g.duration - g.fadeOut) layer.state = 'out';
  if (layer.state === 'out') layer.k -= dt * layer.outRate;
}
```

`outRate` is `1 / fadeOut` normally; when a new gesture interrupts an old one, the old one fades out faster. Tests in `frontend/test/` check that every rig keeps the joint names and rest pose, so a new body cannot silently break gestures.

## A gesture is a function of time

```js
const nod = {
  duration: 1.7, fadeIn: 0.2, fadeOut: 0.35,
  pose(t, ctx) {
    const a = ctx.reduced ? 0.5 : 1;                      // smaller with "reduce motion"
    const tt = Math.min(t, 1.25);
    const dip = 0.5 - 0.5 * Math.cos(2 * Math.PI * 1.6 * tt); // two smooth nods that end at 0
    return { rot: { head: [0.3 * a * dip, 0, 0], neck: [0.12 * a * dip, 0, 0] } };
  },
};
```

There is no list of keyframes: the pose is computed from `t`. That makes gestures easy to scale (`reduced` motion), easy to test (call `pose(t)` for many `t` and check the numbers stay small) and smooth at any frame rate.

## Blending in order

```text
rot = idle(time)                      breathing, sway
rot += mood posture                   added, small
for each layer, oldest first:
    w = easeInOutCubic(k)
    rot = lerp(rot, layer.pose(t), w)  per joint, per axis
```

Because each layer interpolates from what is already there, a layer at weight 1 replaces earlier ones on the joints it names and leaves other joints alone. A wave (right arm) and a nod (head) play together without trouble.

## Worked example: why the ease matters

With `fadeIn = 1` and a pose of 1 radian, after 0.25 s:

| | weight | head angle |
|---|---|---|
| linear `k` | 0.25 | 0.25 |
| `easeInOutCubic(k)` | 0.0625 | 0.0625 |

The eased curve starts slowly, is fastest in the middle and slows down again at 1. Real arms accelerate and decelerate; the ease copies that.

## Common mistakes

- Writing gesture code that reaches into the rig's meshes (`body.children[3]`). The next body breaks it.
- Forgetting to clamp `k` to 0..1 before easing: `easeInOutCubic(1.2)` is not 1.
- Removing a finished layer before resolving its promise: code waiting on `play()` hangs forever.
- No "reduce motion" path. THREE-DIMENSION honours `prefers-reduced-motion` by shrinking every gesture.

## Interview questions

**1. How would you design an animation system that works on different characters?**
Define a small skeleton contract (named joints, a rest pose, axis conventions). Animations write rotations for those names. Each character maps the contract onto its own bones.

**2. What is linear interpolation, and where is it used here?**
`a + (b - a) * t`. It moves each joint angle from the current pose towards a gesture's pose by the layer's weight.

**3. Why return a Promise from `play()`?**
The caller can wait for a gesture to finish (disable a button, chain the next action) without polling.

**4. What is the risk of interpolating Euler angles?**
Large rotations can take odd paths or hit gimbal lock. Small, per-axis rotations on named joints are fine; for big ones you would interpolate quaternions (`slerp`).

## Predict the output

```js
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
console.log(ease(0), ease(0.5), ease(1));
console.log(ease(0.25).toFixed(4), ease(0.75).toFixed(4));
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
0 0.5 1
0.0625 0.9375
```

The curve is symmetric: a quarter of the way in it has done 6.25 %, three quarters of the way 93.75 %.
