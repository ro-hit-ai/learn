// Project 2, milestone 1: catalogue.  Run: node --test acceptance/m1.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { client } from './helpers.mjs';
import { admin, product, shopper } from './shop-helpers.mjs';

test('only admins can create products', async () => {
  const body = { name: 'x', priceCents: 1, stock: 1 };
  assert.equal((await client()('/api/products', { method: 'POST', body })).status, 401);
  assert.equal((await (await shopper())('/api/products', { method: 'POST', body })).status, 403);
});

test('prices are whole numbers of cents and stock cannot be negative', async () => {
  const call = await admin();
  for (const bad of [{ priceCents: 9.99 }, { priceCents: -5 }, { stock: -1 }, { name: '' }]) {
    const res = await call('/api/products', { method: 'POST', body: { name: 'ok', priceCents: 100, stock: 1, ...bad } });
    assert.equal(res.status, 400, JSON.stringify(bad));
  }
});

test('anyone can browse, search and page', async () => {
  const tag = `zz${Date.now()}`;
  for (const n of [1, 2, 3]) await product({ name: `${tag} ${n}` });
  const res = await client()(`/api/products?q=${tag}&limit=2`);
  assert.equal(res.data.total, 3);
  assert.equal(res.data.items.length, 2);
  assert.equal(res.data.pages, 2);
  assert.equal((await client()('/api/products?q=.*')).status, 200);
});

test('a single product, or 404', async () => {
  const p = await product();
  assert.equal((await client()(`/api/products/${p.id}`)).data.product.name, p.name);
  assert.equal((await client()('/api/products/000000000000000000000000')).status, 404);
});
