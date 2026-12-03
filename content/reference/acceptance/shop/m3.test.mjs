// Project 2, milestone 3: checkout with a payment sandbox.  Run: node --test acceptance/m3.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { checkout, product, setItem, shopper, stockOf } from './shop-helpers.mjs';

async function filled(quantity = 2, fields = {}) {
  const call = await shopper();
  const p = await product({ priceCents: 300, stock: 5, ...fields });
  await setItem(call, p.id, quantity);
  return { call, p };
}

test('checkout creates a pending order, a payment and reserves stock', async () => {
  const { call, p } = await filled();
  const res = await checkout(call);
  assert.equal(res.status, 201);
  assert.equal(res.data.order.status, 'pending');
  assert.equal(res.data.order.totalCents, 600);
  assert.equal(res.data.payment.amountCents, 600);
  assert.equal(await stockOf(p.id), 3);
});

test('the same Idempotency-Key never creates a second order', async () => {
  const { call, p } = await filled();
  const key = crypto.randomUUID();
  const first = await checkout(call, key);
  const second = await checkout(call, key);
  assert.equal(second.status, 200);
  assert.equal(second.data.order.id, first.data.order.id);
  assert.equal(await stockOf(p.id), 3);
});

test('missing key and empty cart are 400', async () => {
  const { call } = await filled();
  assert.equal((await call('/api/checkout', { method: 'POST', body: {} })).status, 400);
  assert.equal((await checkout(await shopper())).status, 400);
});

test('two buyers cannot both buy the last item', async () => {
  const p = await product({ stock: 1 });
  const [a, b] = [await shopper(), await shopper()];
  await setItem(a, p.id, 1);
  await setItem(b, p.id, 1);
  const statuses = (await Promise.all([checkout(a), checkout(b)])).map((r) => r.status).sort();
  assert.deepEqual(statuses, [201, 409]);
  assert.equal(await stockOf(p.id), 0);
});

test('orders are private', async () => {
  const { call } = await filled();
  const { data } = await checkout(call);
  assert.equal((await call(`/api/orders/${data.order.id}`)).status, 200);
  assert.equal((await (await shopper())(`/api/orders/${data.order.id}`)).status, 404);
});
