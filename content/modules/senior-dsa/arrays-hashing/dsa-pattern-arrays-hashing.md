# Pattern: arrays and hashing

## 5-minute revision card

**Key rules**

- Ask what you need to look up, and store exactly that.
- Map and Set lookups are constant time on average.
- One pass: check first, then add.
- Prefix sums turn range sums into subtraction.
- State time and space before coding.

**3 gotchas**

- Object keys become strings; Map keys keep their type.
- Arrays and objects as keys compare by reference.
- includes inside a loop hides a quadratic cost.

**3 interview one-liners**

- *Seen before?* Set.
- *How many or where?* Map.
- *Subarray sum?* Prefix sums in a Map.

---

**Track:** Senior · **Level:** CORE. Read this, then solve the problems in this topic in order.

## Mental model

A **cloakroom with numbered tags**: instead of searching every coat, you go straight to the hook.

## Recognise it

"Has this appeared?", "count each", "group items that share something", "find a pair".

```text
for each item:
   is what I need already in the map?  -> answer
   record the item
```

## Frequency

```js
const count = new Map();
for (const c of 'banana') count.set(c, (count.get(c) ?? 0) + 1);
console.log([...count].map(([k, v]) => k + v).join(' '));   // -> b1 a3 n2
```

## Group by a signature

```js
const groups = new Map();
for (const w of ['tab', 'bat', 'cat']) {
  const key = [...w].sort().join('');
  groups.set(key, [...(groups.get(key) ?? []), w]);
}
console.log(JSON.stringify([...groups.values()]));
// output:
//   [["tab","bat"],["cat"]]
```

## Prefix sums

```js
const a = [3, 1, 4, 1];
const p = [0];
for (const x of a) p.push(p.at(-1) + x);
console.log(p.join(), p[3] - p[1]);   // -> 0,3,4,8,9 5
```

## Common mistakes

- - Nested loops where one pass would do.
- - Using truthiness when 0 is a valid value.
- - Forgetting the empty prefix.
- - Mutating the input unexpectedly.
- - Building a new key array inside the inner loop.

## Interview questions

**1. When do you reach for a hash map?**
When repeated searching dominates and a key identifies what you search for.

**2. Cost of Map operations?**
Constant on average.

**3. Space trade-off?**
Linear extra memory to remove a factor of n in time.

**4. Object or Map?**
Map for arbitrary keys and frequent changes; objects for fixed records.

**5. What is a prefix sum?**
The running total up to each position.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const m = new Map();
m.set(1, 'number').set('1', 'string');
const o = {};
o[1] = 'number'; o['1'] = 'string';
console.log(m.size, Object.keys(o).length);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 1
```

A Map distinguishes the number from the string; object keys are converted to strings.
