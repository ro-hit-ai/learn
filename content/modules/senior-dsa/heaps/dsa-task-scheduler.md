# Task scheduler

**Difficulty:** Medium · about 35 minutes

`tasks` are letters. Each takes one unit of time, and two runs of the **same** letter need at least `n` units between them (idle time allowed). Return the minimum total time.

## Examples

```js
leastInterval(['A', 'A', 'A', 'B', 'B', 'B'], 2)
// → 8
leastInterval(['A', 'C', 'A', 'B', 'D', 'B'], 1)
// → 6
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Forgetting that the answer is at least the number of tasks.
- Ignoring ties for the highest frequency.
