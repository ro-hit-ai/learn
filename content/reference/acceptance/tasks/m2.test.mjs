// Project 1, milestone 2: authentication.  Run: node --test acceptance/m2.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { client, signUp, unique } from './helpers.mjs';

test('register creates a session with an httpOnly cookie and hides the hash', async () => {
  const call = client();
  const { res, email } = await signUp(call);
  assert.match(res.setCookie.join(), /HttpOnly/i);
  assert.equal(res.data.user.email, email);
  assert.ok(!JSON.stringify(res.data).toLowerCase().includes('hash'));
  assert.equal((await call('/api/auth/me')).data.user.email, email);
});

test('duplicate email is 409 and weak input is 400', async () => {
  const { email } = await signUp(client());
  const again = await client()('/api/auth/register', { method: 'POST', body: { name: 'x', email, password: 'password123' } });
  assert.equal(again.status, 409);
  const weak = await client()('/api/auth/register', { method: 'POST', body: { name: '', email: 'nope', password: '1' } });
  assert.equal(weak.status, 400);
});

test('wrong password and unknown email look the same', async () => {
  const { email } = await signUp(client());
  const wrong = await client()('/api/auth/login', { method: 'POST', body: { email, password: 'wrong-password' } });
  const unknown = await client()('/api/auth/login', { method: 'POST', body: { email: unique(), password: 'wrong-password' } });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.data.error.message, unknown.data.error.message);
});

test('login, then logout', async () => {
  const { email, password } = await signUp(client());
  const call = client();
  assert.equal((await call('/api/auth/me')).status, 401);
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { email, password } })).status, 200);
  assert.equal((await call('/api/auth/me')).status, 200);
  assert.equal((await call('/api/auth/logout', { method: 'POST' })).status, 204);
  assert.equal((await call('/api/auth/me')).status, 401);
});
