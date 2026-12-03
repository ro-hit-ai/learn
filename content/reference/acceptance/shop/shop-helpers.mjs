// Project 2 helpers. Start your server with:
//   ADMIN_EMAIL=admin@shop.dev  WEBHOOK_SECRET=test-webhook-secret
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { client, signUp } from './helpers.mjs';

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@shop.dev';
export const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? 'test-webhook-secret';

export async function admin() {
  const call = client();
  const body = { name: 'Admin', email: ADMIN_EMAIL, password: 'password123' };
  const made = await call('/api/auth/register', { method: 'POST', body });
  if (made.status !== 201) assert.equal((await call('/api/auth/login', { method: 'POST', body })).status, 200);
  return call;
}
export async function shopper() { const call = client(); await signUp(call); return call; }
export async function product(fields = {}) {
  const res = await (await admin())('/api/products', { method: 'POST', body: { name: `Item ${Math.random().toString(36).slice(2, 8)}`, priceCents: 500, stock: 10, ...fields } });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data.product;
}
export const setItem = (call, productId, quantity, extra = {}) => call('/api/cart/items', { method: 'PUT', body: { productId, quantity, ...extra } });
export const checkout = (call, key = crypto.randomUUID()) => call('/api/checkout', { method: 'POST', body: {}, headers: { 'Idempotency-Key': key } });
export const stockOf = async (id) => (await client()(`/api/products/${id}`)).data.product.stock;

// What the payment provider would send: the raw body signed with the shared secret.
export function webhook(event, secret = WEBHOOK_SECRET) {
  const raw = JSON.stringify(event);
  const signature = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return client()('/api/webhooks/payments', { method: 'POST', raw, headers: { 'x-signature': signature } });
}
