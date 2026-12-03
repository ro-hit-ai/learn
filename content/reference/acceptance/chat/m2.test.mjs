// Project 3, milestone 2: WebSocket messaging.  Run: node --test acceptance/m2.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { connect, joined, member, open, room, ticketFor } from './chat-helpers.mjs';

test('a bad ticket is closed, and a ticket works only once', async () => {
  const bad = open('nonsense');
  assert.ok(await bad.closed);
  const call = await member('A');
  const ticket = await ticketFor(call);
  const first = open(ticket);
  await first.ready;
  const second = open(ticket);
  assert.ok(await second.closed);
  first.close();
});

test('members receive each other\'s messages with the server\'s idea of who sent them', async () => {
  const asha = await member('Asha');
  const ravi = await member('Ravi');
  const id = await room(asha, ravi);
  const a = await joined(asha, id);
  const r = await joined(ravi, id);
  a.send({ type: 'message', roomId: id, text: ' hello ', userName: 'Impostor' });
  for (const socket of [a, r]) {
    const { message } = await socket.next('message');
    assert.equal(message.text, 'hello');
    assert.equal(message.userName, 'Asha');
    assert.equal(message.roomId, id);
  }
  a.close(); r.close();
});

test('outsiders cannot join or send', async () => {
  const owner = await member('O');
  const id = await room(owner);
  const stranger = await connect(await member('S'));
  stranger.send({ type: 'join', roomId: id });
  assert.equal((await stranger.next('error')).code, 'forbidden');
  stranger.send({ type: 'message', roomId: id, text: 'hi' });
  assert.equal((await stranger.next('error')).code, 'forbidden');
  stranger.close();
});

test('bad messages get an error and the socket survives', async () => {
  const call = await member('B');
  const id = await room(call);
  const s = await joined(call, id);
  for (const bad of [{ type: 'message', roomId: id, text: '   ' }, { type: 'message', roomId: id, text: 'x'.repeat(501) }, { type: 'dance' }]) {
    s.send(bad);
    assert.equal((await s.next('error')).code, 'invalid');
  }
  s.raw('not json');
  assert.equal((await s.next('error')).code, 'invalid');
  s.send({ type: 'message', roomId: id, text: 'still here' });
  await s.next('message');
  s.close();
});
