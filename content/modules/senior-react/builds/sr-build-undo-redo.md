# Build: undo and redo

## 5-minute revision card

**Key rules**

- History is past, present and future.
- A new change empties the future.
- Ignore changes that change nothing.
- Never mutate stored snapshots.
- Limit history size.

**3 gotchas**

- Strict mode runs reducers twice: mutation shows up as double history.
- Every keystroke as a history step is annoying.
- Native input undo and your shortcut can collide.

**3 interview one-liners**

- *Undo?* Move present to future and take the last past.
- *Why a reducer?* All three parts change atomically.
- *Memory control?* Cap the past or store commands.

---

**Track:** Senior · **Level:** BUILD.

## Mental model

Two **stacks of photographs**: what was, and what you stepped back from. Taking a new photo throws away the second stack.

## Moves

```text
set(x):  past + present   present = x            future = []
undo:    future gains present, present = last past
redo:    past gains present,   present = first future
```

## Pure core

```js
const undo = ({ past, present, future }) => (past.length ? { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] } : { past, present, future });
console.log(JSON.stringify(undo({ past: [1, 2], present: 3, future: [] })));
// output:
//   {"past":[1],"present":2,"future":[3]}
```

## Common mistakes

- - Three separate state variables drifting apart.
- - Mutating arrays.
- - Redo kept after a new change.
- - Unlimited memory.
- - Buttons enabled when nothing to do.

## Interview questions

**1. How do you implement undo and redo?**
Keep past, present and future and move values between them in a pure reducer.

**2. Snapshots versus commands?**
Snapshots are simple but heavier; commands store inverses and save memory.

**3. How group rapid edits?**
Merge changes within a short window or commit on blur.

**4. How about collaborative editing?**
Undo should affect your own operations, which needs operation-based approaches.

**5. How cap history?**
Drop the oldest entries beyond a limit.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const reducer = (s, v) => ({ past: [...s.past, s.present], present: v });
const s0 = { past: [], present: 'a' };
const first = reducer(s0, 'b');
const again = reducer(s0, 'b');
console.log(first.past.length, again.past.length, s0.past.length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 1 0
```

A pure reducer gives the same result when run twice and leaves the input unchanged.
