// Project 3 helpers. Uses the WebSocket client built into Node 22+.
import assert from 'node:assert/strict';
import { BASE, client, signUp } from './helpers.mjs';

export async function member(name) { const call = client(); await signUp(call, { name }); return call; }
export async function room(owner, ...others) {
  const res = await owner('/api/rooms', { method: 'POST', body: { name: 'general' } });
  assert.equal(res.status, 201);
  for (const o of others) assert.equal((await o(`/api/rooms/${res.data.room.id}/join`, { method: 'POST' })).status, 200);
  return res.data.room.id;
}
export async function ticketFor(call) { return (await call('/api/ws-ticket', { method: 'POST', body: {} })).data.ticket; }

// A socket with a mailbox: next(type) waits for the next message of that type.
export function open(ticket) {
  const ws = new WebSocket(`${BASE.replace(/^http/, 'ws')}/ws?ticket=${ticket}`);
  const inbox = [];
  const waiting = [];
  let closed = null;
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    const i = waiting.findIndex((w) => w.match(msg));
    if (i >= 0) waiting.splice(i, 1)[0].resolve(msg);
    else inbox.push(msg);
  });
  const done = new Promise((resolve) => ws.addEventListener('close', (e) => { closed = e.code; resolve(e.code); }));
  const next = (type, test = () => true, ms = 3000) => {
    const match = (m) => m.type === type && test(m);
    const i = inbox.findIndex(match);
    if (i >= 0) return Promise.resolve(inbox.splice(i, 1)[0]);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no "${type}" within ${ms}ms (socket ${closed ?? 'open'})`)), ms);
      waiting.push({ match, resolve: (m) => { clearTimeout(timer); resolve(m); } });
    });
  };
  const ready = new Promise((resolve) => { ws.addEventListener('open', resolve); done.then(resolve); });
  return { ws, next, ready, closed: done, send: (m) => ws.send(JSON.stringify(m)), raw: (s) => ws.send(s), close: () => ws.close() };
}
export async function connect(call) { const socket = open(await ticketFor(call)); await socket.ready; return socket; }
export async function joined(call, roomId, extra = {}) {
  const socket = await connect(call);
  socket.send({ type: 'join', roomId, ...extra });
  socket.first = await socket.next('joined');
  return socket;
}
