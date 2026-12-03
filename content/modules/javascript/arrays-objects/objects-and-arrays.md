# Objects and arrays

Almost all real data is **objects** (a user, a product) and **arrays** (a list of users). This lesson covers
creating, reading and changing them, and the single most important idea about them: **references**.

## Mental model

An object or array lives somewhere in memory like a **house**. A variable doesn't hold the house; it holds the
**address written on a card**. `const b = a` copies the *card*, not the house, so both variables lead to the same house.
Repaint it through `b` and `a` sees the new paint. Primitives (numbers, strings) are different: they're written directly
on the card, so copying the card copies the value.

## Objects: named values

```js
const user = {
  name: 'Asha',
  age: 24,
  skills: ['html', 'css'],
  address: { city: 'Pune' },
  greet() { return `Hi, I'm ${this.name}`; },
};

user.name;            // dot notation
user['age'];          // bracket notation: needed for dynamic keys
const key = 'name';
user[key];            // 'Asha'

user.age = 25;        // update
user.email = 'a@x.dev';  // add
delete user.email;       // remove
'age' in user;           // true

user.address?.city;   // optional chaining: undefined instead of a crash if address is missing
```

Looping over an object:

```js
Object.keys(user);     // ['name', 'age', ...]
Object.values(user);
Object.entries(user);  // [['name', 'Asha'], ['age', 25], ...]
for (const [key, value] of Object.entries(user)) console.log(key, value);
```

## Arrays: ordered lists

```js
const nums = [10, 20, 30];
nums[0];               // 10  (indexes start at 0)
nums.length;           // 3
nums.at(-1);           // 30  (last item)

nums.push(40);         // add to end      (mutates)
nums.pop();            // remove from end (mutates)
nums.unshift(5);       // add to start    (mutates)
nums.shift();          // remove from start (mutates)
nums.includes(20);     // true
nums.indexOf(30);      // 2
nums.slice(0, 2);      // [10, 20] new array, original untouched
nums.splice(1, 1);     // removes 1 item at index 1 (mutates!)
nums.join(', ');       // '10, 30'

for (const n of nums) console.log(n);   // for...of for arrays
```

**Mutating vs non-mutating** matters a lot in React (Week 2): React needs *new* arrays and objects to notice changes.

## References in action

```js
const a = { count: 1 };
const b = a;          // same object
b.count = 2;
console.log(a.count); // 2

[1, 2] === [1, 2];    // false: two different arrays (different addresses)
```

`===` on objects compares **addresses**, not contents.

## Copying

```js
const copy = { ...user };            // shallow copy of an object
const listCopy = [...nums];          // shallow copy of an array
const deep = structuredClone(user);  // deep copy (nested objects copied too)
```

A **shallow** copy only copies the top level. `copy.address` is still the *same* object as `user.address`.

## JSON

JSON is a text format for data, used by every API you'll call:

```js
const text = JSON.stringify({ name: 'Asha', tags: ['a'] });  // '{"name":"Asha","tags":["a"]}'
const data = JSON.parse(text);                                 // back to an object
```

JSON keys must be in double quotes, and it can't hold functions or `undefined`.

## Common mistakes

- **Expecting `const b = a` to copy.** It copies the reference. Use spread or `structuredClone`.
- **Assuming spread copies nested objects.** It's shallow.
- **Comparing objects or arrays with `===`** to check equal contents. Compare fields instead.
- **Using `splice` when you meant `slice`.** `splice` changes the original.
- **Reading a property of `undefined`** (`user.address.city` when `address` is missing). Use `?.`.
- **Using `for...in` on arrays.** It loops over keys as strings. Use `for...of` or array methods.

## Interview questions

**1. What is the difference between primitive and reference types?**
Primitives are copied by value. Objects and arrays are stored by reference, so copying a variable copies the reference and both point to the same data.

**2. What is the difference between a shallow and a deep copy?**
A shallow copy duplicates only the top level, so nested objects are shared. A deep copy duplicates everything (for example with `structuredClone`).

**3. Why is `[1] === [1]` false?**
`===` compares references for objects, and these are two different arrays in memory.

**4. What is the difference between `slice` and `splice`?**
`slice` returns a new sub-array without changing the original; `splice` adds or removes items in place.

**5. What does optional chaining (`?.`) do?**
It returns `undefined` instead of throwing when the value before `?.` is `null` or `undefined`.

## Key points

- Objects hold named values; arrays hold ordered values.
- Variables hold **references** to objects and arrays; copying a variable shares the data.
- Spread makes shallow copies; `structuredClone` makes deep ones.
- Know which array methods mutate (`push`, `pop`, `splice`, `sort`) and which don't (`slice`, `map`, `filter`).
- `JSON.stringify` and `JSON.parse` convert between objects and text.
