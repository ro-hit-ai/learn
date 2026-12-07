# Layout animations and AnimatePresence

## 5-minute revision card

**Key rules**

- `layout` animates an element smoothly when its size or position changes because of a re-render.
- Two elements with the same `layoutId` animate from one to the other (a "shared element").
- React removes elements instantly; wrap them in `<AnimatePresence>` to give them an `exit` animation.
- Every direct child of AnimatePresence needs a stable, unique `key`.
- `mode="wait"` lets the old element leave before the new one enters.

**3 gotchas**

- A conditional that is **outside** AnimatePresence never plays the exit.
- Index keys break exits when you remove items from the middle of a list.
- `layout` on text can make it look stretched mid-animation; add `layout` to the parent instead, or use `layout="position"`.

**3 interview one-liners**

- *How does layout animation work?* Measure before and after, then animate the difference with transforms (FLIP).
- *Why AnimatePresence?* It keeps a removed child in the DOM until its exit animation finishes.
- *layoutId?* Links two elements so one appears to move into the other's place.

---

**Track:** Core · **Additional**.

## Mental model

React is a **stage manager who yanks actors off stage** the moment they're not in the script. `AnimatePresence` is the polite usher who lets them bow and walk off first. `layout` is the choreographer who makes everyone else glide into the new gaps instead of teleporting.

## layout: animate reflows

```jsx
function Expandable() {
  const [open, setOpen] = useState(false);
  return (
    <motion.div layout onClick={() => setOpen(!open)}
      style={{ background: '#eef2ff', borderRadius: 12, padding: 16, width: open ? 320 : 160 }}>
      <motion.h3 layout="position">Details</motion.h3>
      {open && <p>More text appears here.</p>}
    </motion.div>
  );
}
```

You change normal CSS (here the width and the content); `layout` animates the change. Under the hood Motion measures the old and new boxes and animates between them with transforms, which keeps it smooth (the FLIP technique: First, Last, Invert, Play).

## layoutId: a shared element

```jsx
function Tabs({ tabs, active, onChange }) {
  return (
    <div role="tablist" style={{ display: 'flex', gap: 8 }}>
      {tabs.map((t) => (
        <button key={t} role="tab" aria-selected={active === t} onClick={() => onChange(t)}
          style={{ position: 'relative', padding: '8px 12px' }}>
          {t}
          {active === t && (
            <motion.span layoutId="underline"
              style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: '#6366f1' }} />
          )}
        </button>
      ))}
    </div>
  );
}
```

Only the active tab renders the underline, but because each one has `layoutId="underline"`, Motion slides it from the old tab to the new one.

## AnimatePresence: exit animations

```jsx
import { AnimatePresence, motion } from 'framer-motion';

function Toasts({ toasts, onClose }) {
  return (
    <ul aria-live="polite" style={{ listStyle: 'none', padding: 0 }}>
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.li key={t.id}            // a stable id, never the index
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 80 }}
          >
            {t.text} <button onClick={() => onClose(t.id)} aria-label={`Dismiss ${t.text}`}>x</button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
```

When a toast leaves the array, AnimatePresence keeps it on screen, plays `exit`, then removes it; `layout` makes the others slide up into the gap. `initial={false}` stops the toasts that are there on first render from animating in.

## Swapping one thing for another

```jsx
<AnimatePresence mode="wait">
  <motion.div key={step}
    initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
    <Step number={step} />
  </motion.div>
</AnimatePresence>
```

Changing `key` tells AnimatePresence it is a **different** element: the old step exits, then (`mode="wait"`) the new one enters. Without `mode="wait"` they animate at the same time.

## Worked example: removing from a list

```jsx
export default function Todo() {
  const [items, setItems] = useState([
    { id: 1, text: 'Read the lesson' },
    { id: 2, text: 'Do the practice' },
    { id: 3, text: 'Write the assignment' },
  ]);
  const remove = (id) => setItems((all) => all.filter((i) => i.id !== id));
  return (
    <ul style={{ listStyle: 'none', padding: 0 }}>
      <AnimatePresence>
        {items.map((i) => (
          <motion.li key={i.id} layout exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            {i.text} <button onClick={() => remove(i.id)}>Done</button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
```

Animating `height` to 0 on exit is the one place a layout property is worth it: it closes the gap smoothly. It runs only once per removal.

## Common mistakes

- `{show && <AnimatePresence>...</AnimatePresence>}`: the whole thing disappears at once. Put the condition **inside**.
- Using the array index as `key`.
- Forgetting `exit` (AnimatePresence then removes the element straight away).
- Moving focus nowhere after removing the focused element: send focus somewhere sensible.

## Interview questions

**1. What does the layout prop do?**
Animates an element between its old and new size and position after a re-render.

**2. Why do exit animations need AnimatePresence?**
React removes elements immediately; AnimatePresence delays removal until `exit` finishes.

**3. What is layoutId for?**
Shared-element transitions: two elements with the same id animate as if one moved.

**4. What does mode="wait" change?**
The entering element waits until the exiting one has finished.

**5. Why must keys be stable?**
AnimatePresence tracks children by key to know which one left.
