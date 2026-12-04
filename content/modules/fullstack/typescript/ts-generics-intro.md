# TypeScript: generics introduction

## 5-minute revision card

**Key rules**

- A type parameter links inputs to outputs.
- Let the compiler infer type arguments.
- Constrain with extends when you need a property.
- keyof gives the keys of a type.
- Add a generic only when two places must agree.

**3 gotchas**

- A generic used once usually adds nothing.
- You cannot inspect a type parameter at runtime.
- An unconstrained T has no known properties.

**3 interview one-liners**

- *What is a generic?* A type with a placeholder filled in by the caller.
- *Why not any?* Generics keep the connection between types.
- *Constraint?* T extends Shape.

---

**Track:** 30-day plan, optional TypeScript topic · about 100 minutes.

## Mental model

A generic is a **box with a blank label**. Whatever you put in decides the label, and what you take out has the same one.

## The link

```text
 first<T>(items: T[]) : T | undefined
          |_______________^        same T in and out
```

## Functions

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}
const n = first([1, 2]);              // T is number
const s = first(['a']);               // T is string
console.log(n, s);                    // -> 1 a
const wrong: string | undefined = first([1]);   // error TS2322
```

## Constraints

```ts
function longest<T extends { length: number }>(a: T, b: T): T {
  return b.length > a.length ? b : a;
}
console.log(longest('hi', 'hello'));  // -> hello
longest(1, 2);                        // error TS2345
```

## keyof

```ts
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}
const users = [{ name: 'Asha', age: 24 }];
console.log(pluck(users, 'age')[0]);  // -> 24
pluck(users, 'email');                // error TS2345
```

## Generic types

```ts
type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

function unwrap<T>(result: ApiResult<T>): T {
  if (result.ok) return result.data;
  throw new Error(result.error);
}
console.log(unwrap({ ok: true, data: 5 }));   // -> 5
```

## Utility types

```ts
type Note = { id: number; text: string; done: boolean };
type NewNote = Omit<Note, 'id'>;
type NotePatch = Partial<NewNote>;
type NoteIndex = Record<number, Note>;

const patch: NotePatch = { done: true };
const draft: NewNote = { text: 'x' };         // error TS2741
export type { NoteIndex };
export { patch, draft };
```

## Common mistakes

- - Adding type parameters that appear only once.
- - Replacing a generic with `any`.
- - Forgetting a constraint and then casting.
- - Passing explicit type arguments that inference already finds.
- - Expecting generics to check data at runtime.

## Interview questions

**1. Why generics?**
To write reusable code that preserves the relationship between input and output types.

**2. What does extends do in a type parameter?**
It limits which types may be used and lets you rely on that shape.

**3. What is keyof?**
The union of a type's property names.

**4. Name some utility types.**
Partial, Pick, Omit, Record and Readonly.

**5. Are generics present at runtime?**
No.

## Predict the output

Write your answer down **before** scrolling to the end.

```ts
function toMap<T extends { id: number }>(items: T[]): Map<number, T> {
  return new Map(items.map((i) => [i.id, i]));
}
const m = toMap([{ id: 1, v: 'a' }, { id: 1, v: 'b' }, { id: 2, v: 'c' }]);
console.log(m.size);
console.log(m.get(1)?.v);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2
b
```

A later entry with the same key replaces the earlier one. The generic keeps the type of `v`.
