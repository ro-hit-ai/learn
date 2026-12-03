// Project 1, milestone 1: skeleton and database.  Run: node --test acceptance/m1.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { client } from './helpers.mjs';

const call = client();

test('health reports the API and database are up', async () => {
  const res = await call('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.data, { status: 'ok', db: 'up' });
});

test('unknown routes give a 404 in the standard error shape', async () => {
  const res = await call('/api/definitely-not-here');
  assert.equal(res.status, 404);
  assert.equal(typeof res.data.error.code, 'string');
  assert.equal(typeof res.data.error.message, 'string');
});

test('invalid JSON is a 400, not a crash', async () => {
  const res = await call('/api/auth/login', { method: 'POST', raw: '{bad' });
  assert.equal(res.status, 400);
  assert.ok(res.data.error);
  assert.equal((await call('/api/health')).status, 200);
});
