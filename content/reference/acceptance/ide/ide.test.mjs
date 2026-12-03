// IDE lab tests.  Run: node --test ide.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { total, orderTotal, cheapest } from './buggy.mjs';

test('total includes every line', () => {
  assert.equal(total([{ price: 40, qty: 2 }, { price: 20, qty: 1 }]), 100);
});

test('orderTotal waits for the prices', async () => {
  assert.equal(await orderTotal([{ name: 'chai', qty: 1 }, { name: 'samosa', qty: 2 }]), 80);
});

test('cheapest does not reorder the caller\'s list', () => {
  const items = [{ price: 3 }, { price: 1 }];
  assert.equal(cheapest(items).price, 1);
  assert.equal(items[0].price, 3);
});
