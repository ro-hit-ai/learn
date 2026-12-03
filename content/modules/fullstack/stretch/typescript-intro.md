# STRETCH: TypeScript introduction

Optional in the 30 days. **TypeScript** adds types to JavaScript and catches mistakes while you type.

## Mental model

Types are **shaped sockets**. A plug of the wrong shape simply doesn't fit, so you find out before switching on the power.

## Basics

```ts
let count: number = 0;
function greet(name: string, times = 1): string {
  return `Hi ${name}`.repeat(times);
}
```

## Shapes and unions

```ts
type User = { id: number; name: string; email?: string };
type Status = 'idle' | 'loading' | 'done';
```

## Generics

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}
```

## React

```tsx
type Props = { title: string; onClose: () => void };
function Modal({ title, onClose }: Props) { ... }
```

## Important

Types are **erased** when compiled. Data from a server must still be validated at runtime (zod can derive types from schemas). Prefer `unknown` to `any`.

## Common mistakes

- Using `any` everywhere.
- Believing types validate API data.
- Casting with `as` to silence errors.
- Over-engineering types early.
- Ignoring `strict` mode.

## Interview questions

**1. What does TypeScript add?**
Static type checking and better tooling on top of JavaScript.

**2. Do types exist at runtime?**
No, they are removed during compilation.

**3. any vs unknown?**
any disables checking; unknown requires narrowing before use.

**4. What is a union type?**
A value that may be one of several types.

**5. What are generics?**
Type parameters that let code work with many types safely.

## Key points

- Types catch mistakes early.
- Unions model states.
- Avoid any.
- Validate external data.
