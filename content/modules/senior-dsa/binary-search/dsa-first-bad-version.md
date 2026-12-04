# First bad version

**Difficulty:** Easy · about 20 minutes

Versions `1..n` are good up to some point and bad afterwards. `isBad(v)` tells you which. Return the first bad version, calling `isBad` as few times as possible. At least one version is bad.

## Examples

```js
firstBadVersion(5, checker(4))
// → 4
firstBadVersion(1, checker(1))
// → 1
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Excluding mid when it is bad.
- Computing mid with a 32-bit shift on large ranges.
