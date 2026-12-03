// Project 2, milestone 4: payment webhooks.  Run: node --test acceptance/m4.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { checkout, product, setItem, shopper, stockOf, webhook } from './shop-helpers.mjs';

async function pending() {
  const call = await shopper();
  const p = await product({ stock: 5 });
  await setItem(call, p.id, 2);
  const { data } = await checkout(call);
  const status = async () => (await call(`/api/orders/${data.order.id}`)).data.order.status;
  return { call, p, payment: data.payment, status };
}
const event = (type, paymentId, id = crypto.randomUUID()) => ({ id, type, paymentId });

test('an unsigned or wrongly signed webhook changes nothing', async () => {
  const { payment, status } = await pending();
  assert.equal((await webhook(event('payment.succeeded', payment.id), 'wrong-secret')).status, 401);
  assert.equal(await status(), 'pending');
});

test('success marks the order paid and empties the cart', async () => {
  const { call, payment, status } = await pending();
  assert.equal((await webhook(event('payment.succeeded', payment.id))).status, 200);
  assert.equal(await status(), 'paid');
  assert.equal((await call('/api/cart')).data.items.length, 0);
});

test('failure releases the stock exactly once, even if delivered twice', async () => {
  const { p, payment, status } = await pending();
  const failed = event('payment.failed', payment.id);
  await webhook(failed);
  await webhook(failed);
  assert.equal(await status(), 'failed');
  assert.equal(await stockOf(p.id), 5);
});

test('a late failure cannot undo a paid order', async () => {
  const { p, payment, status } = await pending();
  await webhook(event('payment.succeeded', payment.id));
  await webhook(event('payment.failed', payment.id));
  assert.equal(await status(), 'paid');
  assert.equal(await stockOf(p.id), 3);
});
