// Project 2, milestone 2: cart.  Run: node --test acceptance/m2.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { client } from './helpers.mjs';
import { product, setItem, shopper } from './shop-helpers.mjs';

test('the cart needs a login', async () => {
  assert.equal((await client()('/api/cart')).status, 401);
});

test('totals come from the server, never from the browser', async () => {
  const call = await shopper();
  const p = await product({ priceCents: 250 });
  const res = await setItem(call, p.id, 3, { priceCents: 1 });
  assert.equal(res.data.totalCents, 750);
  assert.equal(res.data.items[0].lineCents, 750);
});

test('setting a quantity replaces it, and zero removes it', async () => {
  const call = await shopper();
  const p = await product({ priceCents: 100 });
  await setItem(call, p.id, 2);
  assert.equal((await setItem(call, p.id, 5)).data.totalCents, 500);
  assert.deepEqual((await setItem(call, p.id, 0)).data, { items: [], totalCents: 0 });
});

test('bad quantities and unknown products are refused', async () => {
  const call = await shopper();
  const p = await product({ stock: 2 });
  assert.equal((await setItem(call, p.id, 3)).status, 409);
  assert.equal((await setItem(call, p.id, -1)).status, 400);
  assert.equal((await setItem(call, p.id, 1.5)).status, 400);
  assert.equal((await setItem(call, '000000000000000000000000', 1)).status, 404);
});

test('carts are private', async () => {
  const a = await shopper();
  const p = await product();
  await setItem(a, p.id, 1);
  assert.equal((await (await shopper())('/api/cart')).data.items.length, 0);
});
