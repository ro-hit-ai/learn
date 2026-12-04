# Frontend design: design tool

## 5-minute revision card

**Key rules**

- Keep a document model separate from rendering.
- Convert between screen and world coordinates.
- Hit test from the top shape down.
- Make every change a command.
- Redraw only on animation frames.

**3 gotchas**

- Storing screen pixels as the document.
- One undo entry per mouse move.
- Thousands of DOM nodes updated while dragging.

**3 interview one-liners**

- *SVG vs canvas?* Elements with events versus pixels you manage.
- *Hit testing?* Finding what is under the pointer.
- *Camera?* Pan and zoom applied to world coordinates.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

A **map and a magnifying glass**: shapes live at fixed places on the map; panning and zooming only move the glass.

## Architecture

```text
Toolbar | Layers | Inspector
        Canvas <- renderer <- scene (shapes by id, order) <- commands
                  camera (x, y, zoom)          |-> undo stack, sync, autosave
```

## Coordinates

```js
const toWorld = (p, cam) => ({ x: p.x / cam.zoom + cam.x, y: p.y / cam.zoom + cam.y });
const w = toWorld({ x: 200, y: 100 }, { x: 50, y: 0, zoom: 2 });
console.log(w.x, w.y);   // -> 150 50
```

## Hit testing

Iterate from top to bottom; use bounding boxes first, exact geometry second; add a spatial index for large scenes.

## Interaction

Pointer down starts a gesture, move previews, up commits **one** command.

## Rendering choices

| | SVG/DOM | canvas | WebGL |
|---|---|---|---|
| events | built in | manual | manual |
| accessibility | easier | needs a parallel structure | same |
| many shapes | slows | good | best |

## Common mistakes

- - Mutating shapes without recording.
- - No zoom around the cursor.
- - Saving the full document on every change.
- - No keyboard operations.
- - Ignoring high density screens.

## Interview questions

**1. Which renderer would you pick?**
SVG for modest shape counts and easy interaction; canvas or WebGL when counts or effects demand it.

**2. How implement undo and redo?**
Commands with apply and invert, grouping a gesture into one entry, clearing redo on a new action.

**3. How keep dragging smooth?**
Update at animation frame rate, redraw only what is needed and keep React out of the hot path.

**4. How save large documents?**
Send incremental operations with periodic snapshots.

**5. How make a canvas accessible?**
Provide an accessible layer list and keyboard commands that mirror canvas actions.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const shapes = [{ id: 'bottom' }, { id: 'top' }];
console.log([...shapes].reverse()[0].id);
console.log(shapes[0].id);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
top
bottom
```

Hit testing walks a reversed copy so the topmost shape is found first without changing drawing order.
