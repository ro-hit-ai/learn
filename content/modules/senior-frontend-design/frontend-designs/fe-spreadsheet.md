# Frontend design: spreadsheet

## 5-minute revision card

**Key rules**

- Store only non-empty cells.
- Keep formulas and values separate.
- Recalculate in dependency order.
- Detect cycles.
- Virtualise rows and columns.

**3 gotchas**

- Recalculating the whole sheet on every keystroke.
- Using eval on formulas.
- A circular reference that recurses for ever.

**3 interview one-liners**

- *Dependency graph?* Which cells must update when one changes.
- *Topological order?* Inputs before the cells that use them.
- *Heavy sheets?* Calculate in a worker.

---

**Track:** Senior · **Level:** STRETCH.

## Mental model

A **row of dominoes with branches**: changing one value must topple exactly those that depend on it, in order, and a loop of dominoes must be spotted before it spins for ever.

## Model

```text
cells: Map "B2" -> { input: "=A1+A2", value: 7, deps: [A1, A2] }
reverse index: A1 -> { B2 }
```

## Recalculation

```text
edit A1 -> find dependents (transitively) -> order -> evaluate -> repaint changed
```

```js
function order(graph, start) {
  const seen = new Set(), out = [];
  const visit = (c) => { if (seen.has(c)) return; seen.add(c); (graph[c] ?? []).forEach(visit); out.unshift(c); };
  visit(start);
  return out;
}
console.log(order({ A1: ['B1', 'C1'], B1: ['C1'] }, 'A1').join());   // -> A1,B1,C1
```

C1 comes after B1 although A1 feeds both.

## Rendering

A two-dimensional window over the grid; one editor input moved to the active cell.

## Editing features

Selection model, clipboard, undo as a stack of reversible commands.

## Common mistakes

- - A DOM input in every cell.
- - No parser, executing user text.
- - No cycle error.
- - Undo by copying the whole sheet.
- - Ignoring keyboard navigation.

## Interview questions

**1. How store a huge sheet?**
A sparse map of filled cells plus sizes for customised rows and columns.

**2. How recalculate efficiently?**
Track dependencies, mark affected cells and evaluate them in topological order.

**3. How handle circular references?**
Detect during traversal and show an error in the cells involved.

**4. How keep the interface responsive?**
Virtualise rendering and move heavy calculation to a worker.

**5. How implement undo?**
Record commands with their inverse or previous values.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const stack = [];
let v = 'a';
const set = (n) => { stack.push(v); v = n; };
set('b'); set('c');
v = stack.pop();
console.log(v, stack.join());
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
b a
```

Undo restores the value saved before the last change; the earlier one remains on the stack.
