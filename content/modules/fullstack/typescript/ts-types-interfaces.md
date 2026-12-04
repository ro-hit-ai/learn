# TypeScript: types and interfaces

## 5-minute revision card

**Key rules**

- Annotate function parameters; let TypeScript infer most locals.
- Use type or interface for object shapes.
- A union models a value that is one of several things.
- Narrow before you use a union.
- Types vanish at runtime.

**3 gotchas**

- any switches checking off and spreads silently.
- A type assertion with as changes nothing at runtime.
- Node strips types but does not check them.

**3 interview one-liners**

- *type or interface?* Both describe shapes; only type can name a union.
- *any or unknown?* unknown forces you to check first.
- *Runtime safety?* Types are erased, so validate outside data.

---

**Track:** 30-day plan, optional TypeScript topic · about 100 minutes. You need Node 22.18 or newer, which can run `.ts` files directly.

## Mental model

Types are **labels on storage boxes**. The compiler reads the labels and stops you putting a shoe in the cutlery box. At runtime the labels are peeled off.

## What the compiler does

```text
 index.ts --> tsc --noEmit --> errors or silence   (checking)
 index.ts --> node          --> types removed, JS runs
```

## Basics and inference

```ts
let count = 0;                       // inferred as number
count = 'two';                       // error TS2322
const price: number = 40;
const tags: string[] = ['hot'];
```

## Functions

```ts
function total(prices: number[], tax = 0): number {
  return prices.reduce((sum, p) => sum + p, 0) * (1 + tax);
}
console.log(total([10, 20]));        // -> 30
total(['10']);                       // error TS2322
```

## Object shapes

```ts
interface User {
  readonly id: number;
  name: string;
  email?: string;
}
const asha: User = { id: 1, name: 'Asha' };
asha.id = 2;                         // error TS2540
const bad: User = { id: 3 };         // error TS2741
```

`type` can describe the same shape, and also unions:

```ts
type Status = 'idle' | 'loading' | 'done';
let s: Status = 'idle';
s = 'finished';                      // error TS2322
```

## Narrowing

```ts
function show(value: string | number): string {
  if (typeof value === 'number') return value.toFixed(2);
  return value.trim();
}
console.log(show(3));                // -> 3.00
console.log(show('  hi '));          // -> hi
```

## Tagged unions

```ts
type Result =
  | { ok: true; data: string[] }
  | { ok: false; error: string };

function describe(r: Result): string {
  return r.ok ? `${r.data.length} items` : r.error;
}
console.log(describe({ ok: false, error: 'offline' }));   // -> offline
```

Checking `ok` tells TypeScript which other fields exist.

## unknown for outside data

```ts
const raw: unknown = JSON.parse('{"name":"Asha"}');
if (typeof raw === 'object' && raw !== null && 'name' in raw) {
  console.log(raw.name);             // -> Asha
}
```

## Common mistakes

- - Reaching for `any` when stuck.
- - Using `as` to silence an error.
- - Believing types validate API responses.
- - Annotating everything that is already inferred.
- - Optional fields everywhere instead of a tagged union.

## Interview questions

**1. What does TypeScript give you?**
Static checking and better editor support on top of JavaScript.

**2. interface versus type?**
Both describe object shapes; interfaces can be reopened and extended, type aliases can also name unions and other types.

**3. any versus unknown?**
any disables checks; unknown accepts anything but requires narrowing before use.

**4. What is narrowing?**
Using runtime checks so the compiler knows a more specific type in that branch.

**5. Do types exist at runtime?**
No, they are removed.

## Predict the output

Write your answer down **before** scrolling to the end.

```ts
type Id = number | string;
const label = (id: Id): string => (typeof id === 'number' ? `#${id + 1}` : id + 1);
console.log(label(4));
console.log(label('4'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
#5
41
```

With a number, `+ 1` adds. With a string it joins text. Narrowing tells the compiler which, but the runtime behaviour is plain JavaScript.
