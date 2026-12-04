# Meeting rooms needed

**Difficulty:** Medium · about 35 minutes

Return the minimum number of rooms for meetings `[start, end]`. A room is free again at the moment a meeting ends.

## Examples

```js
minMeetingRooms([[0, 30], [5, 10], [15, 20]])
// → 2
minMeetingRooms([[7, 10], [2, 4]])
// → 1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Counting total overlaps of one meeting instead of the peak.
- Keeping a room busy when a meeting ends exactly at the next start.
