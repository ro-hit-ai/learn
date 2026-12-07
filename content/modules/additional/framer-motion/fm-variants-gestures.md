# Variants and gestures

## 5-minute revision card

**Key rules**

- **Variants** are named sets of values: `{ hidden: {...}, visible: {...} }`; use `animate="visible"`.
- A parent's variant name flows down to motion children that define the same names.
- `staggerChildren` in the parent's transition starts the children one after another.
- Gestures: `whileHover`, `whileTap`, `whileFocus`, `whileInView`, and `drag`.
- `whileFocus` gives keyboard users the same feedback as `whileHover` gives mouse users.

**3 gotchas**

- Children inherit the variant only if they don't set their own `animate`.
- `whileHover` never fires on touch screens: never hide information behind it.
- A draggable thing needs a keyboard alternative.

**3 interview one-liners**

- *Why variants?* Name states once and orchestrate a whole tree from the parent.
- *Stagger?* Delay each child a little more than the last.
- *dragConstraints?* The box (or a ref to an element) the dragged item must stay inside.

---

**Track:** Core · **Additional**.

## Mental model

Variants are **stage directions**. The director (parent) calls "visible!" once and every actor (child) who knows that cue performs their own part, entering one after another if the director asks for a stagger.

## Variants and stagger

```jsx
const list = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

function Lessons({ titles }) {
  return (
    <motion.ul variants={list} initial="hidden" animate="visible">
      {titles.map((t) => (
        <motion.li key={t} variants={item}>{t}</motion.li>
      ))}
    </motion.ul>
  );
}
```

Only the `ul` says `initial` and `animate`; each `li` picks up the names `hidden` and `visible` from its parent and uses its own values for them.

## Gestures

```jsx
<motion.button
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
  whileFocus={{ boxShadow: '0 0 0 3px #6366f1' }}
  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
>
  Save
</motion.button>
```

`whileTap` also fires when a keyboard user presses Enter on a focused button, and `whileFocus` shows a ring when they Tab to it.

`whileInView` animates when the element scrolls into view:

```jsx
<motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.3 }} />
```

## Drag

```jsx
function Slider() {
  const track = useRef(null);
  return (
    <div ref={track} style={{ width: 300, height: 40, background: '#eee', borderRadius: 20 }}>
      <motion.div
        drag="x"                       // only sideways
        dragConstraints={track}        // stay inside the track
        dragElastic={0.1}              // a little give at the edges
        dragMomentum={false}
        onDragEnd={(event, info) => console.log('moved by', Math.round(info.offset.x))}
        style={{ width: 40, height: 40, borderRadius: 20, background: '#6366f1' }}
      />
    </div>
  );
}
```

`info` has `point`, `offset` (from where the drag started), `delta` and `velocity`. For a real slider, prefer `<input type="range">` styled with CSS: it already works with a keyboard and a screen reader.

## Worked example: a card grid

```jsx
const grid = { show: { transition: { staggerChildren: 0.05 } } };
const card = {
  hidden: { opacity: 0, scale: 0.9 },
  show: { opacity: 1, scale: 1 },
};

export default function Cards() {
  return (
    <motion.div variants={grid} initial="hidden" animate="show"
      style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
      {['HTML', 'CSS', 'JS', 'React', 'Node', 'Mongo'].map((t) => (
        <motion.a key={t} href={`#${t}`} variants={card}
          whileHover={{ y: -4 }} whileFocus={{ y: -4 }} whileTap={{ scale: 0.97 }}
          style={{ display: 'block', padding: 16, borderRadius: 8, background: '#f1f5f9' }}>
          {t}
        </motion.a>
      ))}
    </motion.div>
  );
}
```

The grid has no `hidden` variant of its own; that is fine, the name still passes to the cards.

## Common mistakes

- Setting `animate` on a child and wondering why the parent's variants stop reaching it.
- Hover-only effects that show content.
- Huge staggers: 20 items x 0.2 s is a 4-second wait.
- Drag as the only way to reorder or set a value.

## Interview questions

**1. How do variants propagate?**
A motion parent's variant name is passed to motion children, which animate to their own values for that name.

**2. What does staggerChildren do?**
Starts each child's animation a set time after the previous one.

**3. How do you make hover effects accessible?**
Mirror them with `whileFocus`, and never put essential content behind hover.

**4. How do you limit dragging?**
`drag="x"` or `"y"` for one axis, and `dragConstraints` with a box or a ref.

**5. whileInView vs animate?**
`whileInView` waits until the element enters the viewport.
