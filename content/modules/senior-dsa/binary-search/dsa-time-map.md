# Time based key-value store

**Difficulty:** Medium · about 35 minutes

Implement `class TimeMap` with `set(key, value, timestamp)` and `get(key, timestamp)`. `get` returns the value with the largest stored timestamp that is `<=` the one given, or `''`. Timestamps for a key are set in increasing order.

```js
const t = new TimeMap();
t.set('foo', 'bar', 1);
t.get('foo', 3);   // → 'bar'
t.set('foo', 'baz', 4);
t.get('foo', 5);   // → 'baz'
t.get('foo', 0);   // → ''
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Using a plain object so inherited names look like keys.
- Scanning the list linearly.
- Returning undefined instead of an empty string.
