// Project 3, milestone 1: auth and rooms.  Run: node --test acceptance/m1.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { client } from './helpers.mjs';
import { member, room } from './chat-helpers.mjs';

test('rooms need a login', async () => {
  assert.equal((await client()('/api/rooms')).status, 401);
  assert.equal((await client()('/api/ws-ticket', { method: 'POST', body: {} })).status, 401);
});

test('create, list and join', async () => {
  const asha = await member('Asha');
  const ravi = await member('Ravi');
  const id = await room(asha);
  const find = async (call) => (await call('/api/rooms')).data.items.find((r) => r.id === id);
  assert.equal((await find(asha)).joined, true);
  assert.equal((await find(ravi)).joined, false);
  await ravi(`/api/rooms/${id}/join`, { method: 'POST' });
  await ravi(`/api/rooms/${id}/join`, { method: 'POST' });
  assert.equal((await find(ravi)).joined, true);
});

test('room names are validated and unknown rooms are 404', async () => {
  const call = await member('V');
  assert.equal((await call('/api/rooms', { method: 'POST', body: { name: '  ' } })).status, 400);
  assert.equal((await call('/api/rooms/000000000000000000000000/join', { method: 'POST' })).status, 404);
});
