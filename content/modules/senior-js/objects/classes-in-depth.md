# Classes in depth

## 5-minute revision card

**Key rules**

- Fields are per instance; methods live on the prototype.
- In a subclass, fields are initialised right after `super()` returns.
- `static` members belong to the constructor, not to instances.
- Private names (`#x`) are checked at compile time and invisible outside the class.
- Use accessors and private fields to make invalid states impossible.

**3 gotchas**

- Calling an overridden method from a base constructor runs before the child's fields exist.
- Passing `obj.method` as a callback loses `this`.
- Arrow-function fields fix `this` but create one function per instance.

**3 interview one-liners**

- *When are subclass fields initialised?* Immediately after `super()` returns.
- *Method vs arrow field?* A method is shared on the prototype; an arrow field is per instance with bound `this`.
- *What does `static` mean?* The member lives on the class itself.

---

**Track:** Senior · **Level:** CORE. Classes look familiar from other languages, and that is exactly where the surprises come from.

## Mental model

A class is a **factory with a rulebook**. The prototype is the shared tool wall; fields are the items placed in each new product's own box. A subclass cannot unpack its box until the parent factory has built the product.

## The members

```js
class Account {
  static #opened = 0;
  #balance = 0;
  constructor(owner) {
    this.owner = owner;
    Account.#opened += 1;
  }
  get balance() { return this.#balance; }
  deposit(amount) {
    if (amount <= 0) throw new RangeError('amount must be positive');
    this.#balance += amount;
    return this;
  }
  static get opened() { return Account.#opened; }
}

const a = new Account('Asha').deposit(50).deposit(25);
console.log(a.balance);                    // -> 75
console.log(Account.opened);               // -> 1
console.log(Object.keys(a));               // -> [ 'owner' ]
a.balance = 999;                           // no setter: ignored in sloppy mode
console.log(a.balance);                    // -> 75
```

## Initialisation order

For `new Child()`: the base constructor runs (after the base fields), then child fields are set, then the rest of the child constructor.

```js
class Base {
  constructor() { console.log('base sees ' + this.describe()); }
  describe() { return 'base'; }
}
class Child extends Base {
  label = 'ready';
  constructor() {
    super();
    console.log('child sees ' + this.describe());
  }
  describe() { return String(this.label); }
}
new Child();
// output:
//   base sees undefined
//   child sees ready
```

Never call overridable methods from a constructor.

## Keeping this

```js
class Button {
  label = 'Save';
  handleArrow = () => this.label;
  handleMethod() { return this?.label; }
}
const b = new Button();
const { handleArrow, handleMethod } = b;
console.log(handleArrow());     // -> Save
console.log(handleMethod());    // -> undefined
```

## Checking for private fields

`#x in obj` tells whether an object was built by this class, without throwing.

```js
class Token {
  #secret = 1;
  static isToken(v) { return typeof v === 'object' && v !== null && #secret in v; }
}
console.log(Token.isToken(new Token()));  // -> true
console.log(Token.isToken({}));           // -> false
```

## Common mistakes

- - Using public fields for values that must obey rules.
- - Calling overridden methods in a base constructor.
- - Forgetting `super()` before using `this` in a subclass.
- - Using arrow fields for every method and paying the memory cost.
- - Deep hierarchies where composition would be clearer.

## Interview questions

**1. In what order are fields and constructors run with inheritance?**
Base fields, base constructor body, then derived fields as super returns, then the rest of the derived constructor. That is why a base constructor calling an overridden method sees uninitialised child fields.

**2. How are private fields different from a naming convention such as _name?**
They are enforced by the language: code outside the class body cannot name them at all, they do not appear in key listings and they are not inherited through the prototype chain.

**3. Why can a subclass of Error or Array work with class but not easily with old constructor functions?**
In a derived class the base constructor creates the object, so it gets the built-in's internal behaviour, and its prototype is set to the subclass's prototype.

**4. Method or arrow-function field for event handlers?**
A method plus binding where needed keeps one shared function; an arrow field is convenient and always bound but allocates per instance and cannot be overridden through the prototype.

**5. When would you not use a class?**
For plain data, stateless helpers, or when behaviour is better composed from functions; closures can provide privacy with less ceremony.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
class A {
  static count = 0;
  constructor() { A.count++; }
}
class B extends A {}
new B();
new B();
console.log(A.count, B.count);
console.log(Object.hasOwn(B, 'count'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
2 2
false
```

`A.count++` changes A's own static. `B.count` is found by following B's prototype link to A, so B has no own property.
