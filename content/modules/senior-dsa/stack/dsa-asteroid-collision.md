# Asteroid collision

**Difficulty:** Medium · about 35 minutes

Each number is an asteroid: its size is the absolute value, positive moves right, negative moves left. When two collide the smaller explodes; equal sizes both explode. Return what survives, in order.

## Examples

```js
asteroidCollision([5, 10, -5])
// → [5, 10]
asteroidCollision([8, -8])
// → []
asteroidCollision([10, 2, -5])
// → [10]
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Colliding a left-mover with a left-mover.
- Pushing the newcomer after an equal-size mutual destruction.
