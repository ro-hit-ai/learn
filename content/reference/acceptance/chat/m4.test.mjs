// Project 3, milestone 4: limits and health of connections.  Run: node --test acceptance/m4.test.mjs
// (Running several server instances behind Redis pub/sub is NOT covered by these tests.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { client } from './helpers.mjs';
import { connect, joined, member, room } from './chat-helpers.mjs';

test('ping gets pong', async () => {
  const s = await connect(await member('P'));
  s.send({ type: 'ping' });
  await s.next('pong');
  s.close();
});

test('flooding is rate limited: at most 5 messages a second', async () => {
  const call = await member('F');
  const id = await room(call);
  const s = await joined(call, id);
  for (let i = 0; i < 12; i++) s.send({ type: 'message', roomId: id, text: `m${i}` });
  assert.equal((await s.next('error', (e) => e.code === 'rate_limited')).code, 'rate_limited');
  await new Promise((r) => setTimeout(r, 300));
  const stored = (await call(`/api/rooms/${id}/messages?limit=50`)).data.items;
  assert.equal(stored.length, 5);
  await new Promise((r) => setTimeout(r, 1000));
  s.send({ type: 'message', roomId: id, text: 'later' });
  await s.next('message', (m) => m.message.text === 'later');
  s.close();
});

test('an oversized frame closes the connection without hurting the server', async () => {
  const s = await connect(await member('Big'));
  s.raw('x'.repeat(20_000));
  assert.equal(await s.closed, 1009);
  assert.equal((await client()('/api/health')).status, 200);
});
