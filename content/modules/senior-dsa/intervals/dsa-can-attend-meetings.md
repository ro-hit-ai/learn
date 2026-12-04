# Can attend all meetings

**Difficulty:** Easy · about 20 minutes

Each meeting is `[start, end]`. Return `true` if one person can attend all of them. A meeting may start exactly when another ends.

## Examples

```js
canAttendMeetings([[0, 30], [5, 10], [15, 20]])
// → false
canAttendMeetings([[7, 10], [2, 4]])
// → true
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Comparing all pairs.
- Treating touching meetings as a clash.
- Sorting the caller's array.
