// Project 1, milestone 3: tasks API.  Run: node --test acceptance/m3.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { client, signUp } from './helpers.mjs';

async function user() { const call = client(); await signUp(call); return call; }
const add = (call, title, extra = {}) => call('/api/tasks', { method: 'POST', body: { title, ...extra } });

test('tasks need a login', async () => {
  assert.equal((await client()('/api/tasks')).status, 401);
});

test('create, update and delete', async () => {
  const call = await user();
  const made = await add(call, 'Write tests');
  assert.equal(made.status, 201);
  assert.equal(made.data.task.status, 'open');
  const id = made.data.task.id;
  const done = await call(`/api/tasks/${id}`, { method: 'PATCH', body: { status: 'done' } });
  assert.equal(done.data.task.status, 'done');
  assert.equal((await call(`/api/tasks/${id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await call(`/api/tasks/${id}`, { method: 'DELETE' })).status, 404);
});

test('input is validated', async () => {
  const call = await user();
  assert.equal((await add(call, '   ')).status, 400);
  assert.equal((await add(call, 'x', { status: 'maybe' })).status, 400);
  assert.ok([400, 404].includes((await call('/api/tasks/not-an-id', { method: 'DELETE' })).status));
});

test('you can only see and touch your own tasks', async () => {
  const asha = await user();
  const ravi = await user();
  const { data } = await add(asha, 'secret');
  assert.equal((await ravi('/api/tasks')).data.items.length, 0);
  assert.equal((await ravi(`/api/tasks/${data.task.id}`, { method: 'PATCH', body: { title: 'mine' } })).status, 404);
  assert.equal((await ravi(`/api/tasks/${data.task.id}`, { method: 'DELETE' })).status, 404);
  assert.equal((await asha('/api/tasks')).data.items[0].title, 'secret');
});

test('filtering and pagination', async () => {
  const call = await user();
  for (const t of ['a', 'b', 'c']) await add(call, t);
  await add(call, 'd', { status: 'done' });
  assert.equal((await call('/api/tasks?status=done')).data.total, 1);
  const page = (await call('/api/tasks?limit=3&page=2')).data;
  assert.equal(page.items.length, 1);
  assert.equal(page.pages, 2);
  assert.ok((await call('/api/tasks?limit=100000')).data.items.length <= 50);
});
