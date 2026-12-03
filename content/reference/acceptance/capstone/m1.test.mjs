// Capstone, milestone 1: your core resource.  Edit capstone.config.json to match your app.
// Run from your project folder: node --test acceptance/m1.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { client, signUp } from './helpers.mjs';

const cfg = JSON.parse(fs.readFileSync(new URL('./capstone.config.json', import.meta.url)));
const { resourcePath: path, responseKey: key } = cfg;
async function user() { const call = client(); await signUp(call); return call; }

test('health is up', async () => {
  assert.equal((await client()('/api/health')).data.status, 'ok');
});

test('your resource needs a login', async () => {
  assert.equal((await client()(path)).status, 401);
});

test('full create, read, update, delete', async () => {
  const call = await user();
  const made = await call(path, { method: 'POST', body: cfg.createBody });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const id = made.data[key].id;
  assert.ok((await call(path)).data.items.some((x) => x.id === id));
  assert.equal((await call(`${path}/${id}`, { method: 'PATCH', body: cfg.updateBody })).status, 200);
  assert.equal((await call(`${path}/${id}`, { method: 'DELETE' })).status, 204);
  assert.ok(!(await call(path)).data.items.some((x) => x.id === id));
});

test('other users cannot reach your records', async () => {
  const owner = await user();
  const id = (await owner(path, { method: 'POST', body: cfg.createBody })).data[key].id;
  const other = await user();
  assert.equal((await other(`${path}/${id}`, { method: 'DELETE' })).status, 404);
  assert.ok(!(await other(path)).data.items.some((x) => x.id === id));
});
