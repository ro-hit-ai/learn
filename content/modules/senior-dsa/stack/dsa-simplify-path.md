# Simplify a Unix path

**Difficulty:** Medium · about 35 minutes

Convert an absolute path to canonical form: single slashes, no `.` parts, `..` goes up one level (never above root), and no trailing slash except for root itself.

## Examples

```js
simplifyPath('/home/')
// → '/home'
simplifyPath('/a/./b/../../c/')
// → '/c'
simplifyPath('/../')
// → '/'
```

## How to work on it

Solve it in the editor and run the tests. Try for at least 15 minutes before opening a hint. The worked solution appears on the Assignment tab after you submit your explanation.

## Common mistakes

- Treating any run of dots as special.
- Producing an empty string for the root.
