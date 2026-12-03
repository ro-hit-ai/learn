// Project 3, milestone 3: presence, history and reconnect.  Run: node --test acceptance/m3.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { joined, member, room } from './chat-helpers.mjs';

const say = async (socket, roomId, text) => { socket.send({ type: 'message', roomId, text }); return (await socket.next('message', (m) => m.message.text === text)).message; };

test('presence updates when people arrive and leave', async () => {
  const asha = await member('Asha');
  const ravi = await member('Ravi');
  const id = await room(asha, ravi);
  const a = await joined(asha, id);
  assert.deepEqual(a.first.online, ['Asha']);
  const r = await joined(ravi, id);
  assert.deepEqual(r.first.online, ['Asha', 'Ravi']);
  assert.deepEqual((await a.next('presence')).online, ['Asha', 'Ravi']);
  r.close();
  assert.deepEqual((await a.next('presence', (m) => m.online.length === 1)).online, ['Asha']);
  a.close();
});

test('history is paged, oldest first, and private', async () => {
  const asha = await member('Asha');
  const id = await room(asha);
  const a = await joined(asha, id);
  for (const t of ['1', '2', '3']) await say(a, id, t);
  const page = (await asha(`/api/rooms/${id}/messages?limit=2`)).data;
  assert.deepEqual(page.items.map((m) => m.text), ['2', '3']);
  const older = (await asha(`/api/rooms/${id}/messages?limit=2&before=${page.nextBefore}`)).data;
  assert.deepEqual(older.items.map((m) => m.text), ['1']);
  assert.equal(older.nextBefore, null);
  assert.equal((await (await member('X'))(`/api/rooms/${id}/messages`)).status, 403);
  a.close();
});

test('after reconnecting you receive what you missed', async () => {
  const asha = await member('Asha');
  const ravi = await member('Ravi');
  const id = await room(asha, ravi);
  const a = await joined(asha, id);
  const r = await joined(ravi, id);
  const seen = await say(a, id, 'before');
  await r.next('message');
  r.close();
  await r.closed;
  await say(a, id, 'while away 1');
  await say(a, id, 'while away 2');
  const back = await joined(ravi, id, { since: seen.id });
  assert.deepEqual(back.first.missed.map((m) => m.text), ['while away 1', 'while away 2']);
  a.close(); back.close();
});
