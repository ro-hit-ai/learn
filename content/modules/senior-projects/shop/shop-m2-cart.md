# Milestone 2: cart

## 5-minute revision card

**Key rules**

- Store product ids and quantities; compute prices on read.
- PUT sets a quantity; zero removes.
- Check stock, but reserve only at checkout.
- One cart per user.
- Ignore unknown fields.

**3 gotchas**

- Adding quantities when the contract says set.
- Storing client prices.
- Deleted products left in carts.

**3 interview one-liners**

- *Why PUT?* It is idempotent: the same request gives the same cart.
- *When reserve stock?* At checkout.
- *Total stored or computed?* Computed.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A cart is a **wish list with a calculator**: it holds intentions, and the calculator always uses today's shelf prices.

## Checkpoints

1. Cart model.
2. GET with computed lines.
3. PUT set, remove, validate.
4. Privacy between users.

## Computing

```js
const lines = [{ priceCents: 250, quantity: 3 }, { priceCents: 100, quantity: 1 }];
console.log(lines.reduce((s, l) => s + l.priceCents * l.quantity, 0));   // -> 850
```

## Common mistakes

- - Trusting totals from the browser.
- - Allowing fractions or negatives.
- - Race between two tabs ignored without thought.
- - Not handling missing products.
- - Anonymous carts without a merge plan.

## Interview questions

**1. Why not reserve stock when added to cart?**
Abandoned carts would lock inventory; reserve at checkout or use expiring reservations for scarce goods.

**2. How make cart updates safe with two tabs?**
Use set semantics, or atomic updates and version checks.

**3. How support guest carts?**
Keep them client side or by anonymous id, and merge on login.

**4. What if a price changes before checkout?**
Show current prices and confirm at checkout; the order snapshots them.

**5. Where does validation live?**
On the server, with the client mirroring it for experience.
