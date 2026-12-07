# Framer Motion: animate, initial and transition

## 5-minute revision card

**Key rules**

- Swap a tag for its motion version: `<div>` becomes `<motion.div>`.
- `initial` is where it starts, `animate` is where it goes, `transition` is how.
- When `animate` changes (for example from state), it animates to the new values.
- Animate `x`, `y`, `scale`, `rotate` and `opacity`: they are cheap for the browser.
- Springs feel natural for movement; tweens (duration + ease) suit fades.

**3 gotchas**

- Animating `width`, `height` or `top` makes the browser recalculate layout every frame.
- `initial={false}` skips the first animation; forgetting it makes everything animate on page load.
- `framer-motion` and `motion` are the same library under two package names.

**3 interview one-liners**

- *Spring vs tween?* A spring is physics (stiffness, damping); a tween is a fixed duration and easing curve.
- *Keyframes?* An array of values: `x: [0, 100, 0]`.
- *Why transform and opacity?* The browser can animate them without re-laying out the page.

---

**Track:** Core · **Additional**.

## Mental model

A motion component is a **wind-up toy with a target**. `initial` is where you put it down, `animate` is where it is trying to get to, and `transition` is its spring: stiff and snappy, or soft and floaty. Move the target and it sets off again from wherever it is now.

## Install and import

```bash
npm install framer-motion
```

```jsx
import { motion } from 'framer-motion';
// The same library is also published as "motion": import { motion } from 'motion/react'
```

## Your first animation

```jsx
export default function App() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      style={{ padding: 16, background: '#eef', borderRadius: 8 }}
    >
      Hello
    </motion.div>
  );
}
```

`x`, `y`, `scale` and `rotate` are shortcuts for CSS transforms, so you don't write `transform` strings.

## Animate from state

```jsx
function Toggle() {
  const [on, setOn] = useState(false);
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => setOn(!on)}
      style={{ width: 64, height: 32, borderRadius: 16, padding: 4, background: on ? '#4ade80' : '#ccc' }}
    >
      <motion.span
        animate={{ x: on ? 32 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        style={{ display: 'block', width: 24, height: 24, borderRadius: 12, background: 'white' }}
      />
    </button>
  );
}
```

No animation code runs in the click handler: you change state, `animate` gets a new value, and Motion animates from wherever the knob is now, even if you click again mid-way.

## Transitions

| Option | Example | Meaning |
|---|---|---|
| `duration`, `ease` | `{ duration: 0.3, ease: 'easeInOut' }` | a tween |
| `type: 'spring'` | `{ type: 'spring', stiffness: 300, damping: 20 }` | physics; higher damping = less bounce |
| `delay` | `{ delay: 0.2 }` | wait first |
| `repeat` | `{ repeat: Infinity, repeatType: 'reverse', duration: 1 }` | loop back and forth |
| per value | `{ opacity: { duration: 0.2 }, x: { type: 'spring' } }` | different timing per property |

## Keyframes

```jsx
<motion.div animate={{ rotate: [0, -10, 10, -10, 0] }} transition={{ duration: 0.5 }} />
```

An array runs through each value in turn: a shake for a wrong answer.

## Worked example: a progress bar

```jsx
function Progress({ value }) {   // value from 0 to 1
  return (
    <div role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}
      style={{ height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
      <motion.div
        initial={false}
        animate={{ scaleX: value }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        style={{ height: '100%', background: '#6366f1', transformOrigin: 'left' }}
      />
    </div>
  );
}
```

`scaleX` with `transformOrigin: 'left'` grows the bar without changing its width, so the browser never re-lays out the page. `initial={false}` means it starts at the current value instead of animating from 0 on every page load. The `aria-*` attributes tell screen readers the number; the animation is only decoration.

## Common mistakes

- Animating `width` or `left` instead of `scaleX` or `x`.
- Long, slow animations on things people use often (keep UI feedback around 150 to 300 ms).
- Putting animation logic in click handlers instead of deriving it from state.
- Forgetting that an animation must never be the only way information is shown.

## Interview questions

**1. What do initial, animate and transition do?**
Start values, target values, and how to get from one to the other.

**2. How do you animate on a state change?**
Make `animate` depend on state; Motion animates when the values change.

**3. Why prefer transform and opacity?**
They don't trigger layout, so the browser can animate them smoothly.

**4. Spring or tween?**
Springs for movement and interruptible gestures; tweens for fades and exact timings.

**5. What does initial={false} do?**
Skips the mount animation and renders straight at the `animate` values.

## Predict the output

Motion also exports small helpers. `transform` maps a number from one range to another.

```js
import { transform } from 'framer-motion';
console.log(transform(50, [0, 100], [0, 1]));
console.log(transform(150, [0, 100], [0, 1]));
console.log(transform(25, [0, 100], ['#000000', '#ffffff']));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0.5
1
rgba(128, 128, 128, 1)
```

Values outside the input range are **clamped** by default, so 150 gives 1, not 1.5 (pass `{ clamp: false }` to get 1.5). Colours are mixed too, but not by plain averaging: Motion mixes the **squares** of the channel values, which looks more even to the eye. A quarter of the way from black to white is therefore √(0.25 × 255²) ≈ 128, not 64.
