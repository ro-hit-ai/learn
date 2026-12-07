# Reduced motion and accessible animation

## 5-minute revision card

**Key rules**

- Some people get dizzy or sick from movement on screen (vestibular disorders). Their system setting "reduce motion" becomes the CSS media query `prefers-reduced-motion: reduce`.
- `<MotionConfig reducedMotion="user">` makes every motion component respect it: movement is skipped, opacity and colour still animate.
- `useReducedMotion()` returns `true` when the setting is on, for your own decisions.
- Replace movement with a fade; don't just delete the feedback.
- Animation is decoration: the information must be there without it.

**3 gotchas**

- `reducedMotion="user"` covers Motion components only; CSS animations and Three.js loops need their own check.
- `MotionConfig` reads the setting when components mount: after changing it at runtime, remount (for example with `key`).
- Testing only with your own settings: use DevTools to emulate the preference.

**3 interview one-liners**

- *prefers-reduced-motion?* A media query that reflects the user's OS setting to reduce motion.
- *WCAG?* 2.3.3 (AAA) says motion triggered by interaction can be turned off; 2.2.2 (A) says moving content that lasts more than 5 seconds needs pause/stop/hide.
- *Reduced, not none?* Keep short fades and colour changes; remove travel, zoom, spin and parallax.

---

**Track:** Core · **Additional**.

## Mental model

Reduced motion is **subtitles for movement**. The story stays the same; you change how it is delivered so more people can follow it comfortably.

## The setting

- Windows: Settings > Accessibility > Visual effects > Animation effects (off).
- macOS and iOS: Accessibility > Display (or Motion) > Reduce motion.
- Android: Accessibility > Remove animations.
- Chrome DevTools: Rendering panel > *Emulate CSS media feature prefers-reduced-motion*.

## The whole app at once: MotionConfig

```jsx
import { MotionConfig } from 'framer-motion';

export default function Root() {
  return (
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  );
}
```

With `"user"`, when the setting is on, Motion jumps transform and layout animations straight to their end, while `opacity` and colours still animate. `"always"` and `"never"` force it either way, which is handy for an in-app setting.

## Your own decisions: useReducedMotion

```jsx
import { motion, useReducedMotion } from 'framer-motion';

function Panel({ open }) {
  const reduce = useReducedMotion();
  return (
    <motion.aside
      initial={false}
      animate={open
        ? { opacity: 1, x: 0 }
        : { opacity: 0, x: reduce ? 0 : -240 }}        // fade only when reduced
      transition={{ duration: reduce ? 0.15 : 0.35 }}
      style={{ pointerEvents: open ? 'auto' : 'none' }}
    >
      Menu
    </motion.aside>
  );
}
```

## Plain CSS and other libraries

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

```js
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// For example, stop a Three.js auto-rotation or use frameloop="demand" when reduce is true.
```

This app's own UI uses the same idea: its transitions are switched off when the setting is on.

## Worked example: an in-app switch that overrides the system

```jsx
function App() {
  const [pref, setPref] = useState('user');   // 'user' | 'always' | 'never'
  return (
    <MotionConfig reducedMotion={pref}>
      <label>
        Motion:{' '}
        <select value={pref} onChange={(e) => setPref(e.target.value)}>
          <option value="user">Follow my system setting</option>
          <option value="always">Reduce motion</option>
          <option value="never">Full motion</option>
        </select>
      </label>
      <Content key={pref} />   {/* remount so the new setting takes effect */}
    </MotionConfig>
  );
}
```

`MotionConfig` reads `reducedMotion` when its motion components **mount**. Tested: changing the select while the page was open had no effect on components already on screen until they remounted, so `key={pref}` remounts the content when the choice changes. Save the choice in `localStorage` so it survives reloads.

Tested in a browser with the system setting simulated: with `"user"`, slides and zooms jump straight to their end while opacity still fades; `"never"` animates fully even when the system asks for less motion; `useReducedMotion()` keeps reporting the **system** setting whatever you pass to `MotionConfig`.

## A checklist

- Does anything move for more than 5 seconds without a pause button?
- Is there parallax, zooming or large sliding when the setting is on?
- Is every state change also shown in text, colour or an icon, not only by movement?
- Does it still feel responsive with motion reduced (short fades, instant changes)?

## Common mistakes

- Ignoring the setting entirely.
- Turning off **all** feedback instead of replacing movement with a fade.
- Covering Motion components but forgetting CSS keyframes and canvas loops.
- Looping background animations with no way to stop them.

## Interview questions

**1. What does prefers-reduced-motion tell you?**
The user asked their system to minimise non-essential motion.

**2. How do you respect it in Framer Motion?**
`<MotionConfig reducedMotion="user">` for the app, and `useReducedMotion` for custom choices.

**3. What stays when motion is reduced?**
Opacity and colour transitions; movement, scaling and parallax are removed or replaced.

**4. How do you test it?**
Turn on the OS setting or emulate the media query in DevTools.

**5. Which WCAG criteria are relevant?**
2.2.2 Pause, Stop, Hide (level A) and 2.3.3 Animation from Interactions (level AAA).
