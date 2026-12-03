# Destructuring, spread and rest

Modern JavaScript (and every React component you'll write) leans on three short syntaxes:
**destructuring** to unpack values, **spread** to expand them, and **rest** to collect them.

## Mental model

- **Destructuring** is **unpacking a suitcase** into named drawers in one move.
- **Spread** (`...` on the right side, where a value is used) **pours** the contents of an array or object out, into a new one.
- **Rest** (`...` on the left side, or in parameters) is the **"everything else" bag** that collects the leftovers.

Same three dots; the side of the `=` tells you which one it is.

## Object destructuring

```js
const user = { name: 'Asha', age: 24, city: 'Pune' };

const { name, age } = user;                 // name = 'Asha', age = 24
const { city: hometown } = user;            // rename: hometown = 'Pune'
const { country = 'India' } = user;         // default when missing
const { address: { pin } = {} } = user;     // nested, with a safe default
```

In function parameters (you'll see this in every React component):

```js
function Card({ title, subtitle = 'No subtitle' }) {
  return `${title} - ${subtitle}`;
}
Card({ title: 'Hello' });
```

## Array destructuring

Position matters, not names:

```js
const [first, second] = ['red', 'green', 'blue'];   // 'red', 'green'
const [, , third] = ['red', 'green', 'blue'];       // skip items: 'blue'
let a = 1, b = 2;
[a, b] = [b, a];                                    // swap
const [count, setCount] = useState(0);             // React!
```

## Spread: expand into a new array or object

```js
const base = [1, 2];
const more = [...base, 3, 4];                // [1, 2, 3, 4]
const merged = [...base, ...[9, 8]];         // [1, 2, 9, 8]

const defaults = { theme: 'light', lang: 'en' };
const prefs = { ...defaults, theme: 'dark' };  // later keys win: { theme: 'dark', lang: 'en' }

const updated = { ...user, age: 25 };        // copy with one field changed (React state updates!)

Math.max(...[3, 9, 2]);                       // spread into function arguments: 9
```

## Rest: collect the leftovers

```js
const { name, ...others } = user;            // others = { age: 24, city: 'Pune' }
const [head, ...tail] = [1, 2, 3, 4];        // head = 1, tail = [2, 3, 4]

function sum(...nums) {                       // rest parameter: all arguments as an array
  return nums.reduce((t, n) => t + n, 0);
}
sum(1, 2, 3);                                  // 6
```

Rest must come **last**: `const [...a, b] = arr` is a syntax error.

## Removing a key without mutating

```js
const { password, ...safeUser } = userFromDb;   // safeUser has everything except password
```

## Common mistakes

- **Destructuring from `undefined`:** `const { a } = undefined` throws. Give a default: `function f({ a } = {})`.
- **Thinking spread deep-copies.** `{ ...user }` shares nested objects with `user`.
- **Getting the order wrong when merging:** `{ age: 25, ...user }` keeps the *old* age, because later keys win.
- **Mixing up array (by position) and object (by name) destructuring.**
- **Putting rest anywhere but last.**

## Interview questions

**1. What is destructuring?**
Syntax to unpack values from arrays (by position) or properties from objects (by name) into variables.

**2. What is the difference between spread and rest?**
Both use `...`. Spread expands an iterable or object into elements; rest collects remaining elements into an array or object (in destructuring or parameters).

**3. How do you copy an object and change one property without mutating it?**
`const updated = { ...obj, key: newValue }`.

**4. What happens with duplicate keys when spreading objects?**
The later one wins: `{ ...a, ...b }` takes `b`'s value for keys in both.

**5. How do you give default values when destructuring?**
`const { size = 'md' } = props;`, or in parameters `function f({ size = 'md' } = {})`.

## Key points

- Destructure objects by name (with rename and defaults), arrays by position.
- Spread `...` builds new arrays/objects; later keys win.
- Rest `...` collects "everything else" and must come last.
- Spread is a **shallow** copy.
- `{ ...obj, changed }` is the standard way to update data immutably, which React relies on.
