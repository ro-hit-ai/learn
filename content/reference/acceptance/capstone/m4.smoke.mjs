// Capstone, milestone 4: smoke test a running deployment.
//   BASE_URL=https://your-app.example.com node --test acceptance/m4.smoke.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BASE, client, signUp } from './helpers.mjs';

const cfg = JSON.parse(fs.readFileSync(new URL('./capstone.config.json', import.meta.url)));
const call = client();

test('health reports the database is up', async () => {
  assert.deepEqual((await call('/api/health')).data, { status: 'ok', db: 'up' });
});

test('protected data is not public', async () => {
  assert.equal((await call(cfg.resourcePath)).status, 401);
});

test('errors are tidy: no stack traces', async () => {
  for (const res of [await call('/api/auth/login', { method: 'POST', raw: '{bad' }), await call('/api/nope')]) {
    assert.ok(res.status === 400 || res.status === 404);
    assert.ok(!/ at |node_modules|\.js:\d+/.test(JSON.stringify(res.data)));
  }
});

test('basic security header and cookie flags', async () => {
  const { res } = await signUp(client());
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const cookie = res.setCookie.join();
  assert.match(cookie, /HttpOnly/i);
  if (BASE.startsWith('https')) assert.match(cookie, /Secure/i);
});
