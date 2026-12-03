// Project 1, milestone 4: React client.  Put in client/acceptance/ and run:
//   npx vitest run acceptance --environment jsdom
import { afterEach, beforeEach, expect, test } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';

// A fake API that follows the same contract as your server.
let db;
const reply = (status, body) => Promise.resolve({ ok: status < 400, status, json: async () => body });
const fakeFetch = (url, options = {}) => {
  const path = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  const method = options.method ?? 'GET';
  const body = options.body ? JSON.parse(options.body) : undefined;
  if (path === '/api/auth/me') return db.user ? reply(200, { user: db.user }) : reply(401, { error: { message: 'Please log in' } });
  if (path === '/api/auth/login') { db.user = { id: '1', name: 'A', email: body.email }; return reply(200, { user: db.user }); }
  if (path === '/api/tasks' && method === 'GET') return reply(200, { items: db.tasks.map((t) => ({ ...t })), total: db.tasks.length, page: 1, pages: 1 });
  if (path === '/api/tasks') {
    if (body.title === 'fail') return reply(500, { error: { message: 'Could not save' } });
    const task = { id: String(db.tasks.length + 1), title: body.title, status: 'open' };
    db.tasks.unshift(task);
    return reply(201, { task: { ...task } });
  }
  const found = db.tasks.find((t) => path === `/api/tasks/${t.id}`);
  if (found && method === 'PATCH') { Object.assign(found, body); db.patches.push(body); return reply(200, { task: { ...found } }); }
  return reply(404, { error: { message: 'Not found' } });
};

const realFetch = globalThis.fetch;
beforeEach(() => { db = { user: null, tasks: [{ id: '1', title: 'Buy milk', status: 'open' }], patches: [] }; globalThis.fetch = fakeFetch; });
afterEach(() => { cleanup(); globalThis.fetch = realFetch; });

async function logIn(user) {
  await user.type(await screen.findByLabelText(/email/i), 'a@b.co');
  await user.type(screen.getByLabelText(/password/i), 'password123');
  await user.click(screen.getByRole('button', { name: /log in/i }));
  await screen.findByRole('checkbox', { name: 'Buy milk' });
}

test('shows the login form to guests', async () => {
  render(<App />);
  expect(await screen.findByRole('button', { name: /log in/i })).toBeTruthy();
});

test('logs in and lists tasks', async () => {
  render(<App />);
  await logIn(userEvent.setup());
});

test('adds a task', async () => {
  const user = userEvent.setup();
  render(<App />);
  await logIn(user);
  await user.type(screen.getByRole('textbox', { name: /new task/i }), 'Walk dog');
  await user.click(screen.getByRole('button', { name: /^add$/i }));
  expect(await screen.findByRole('checkbox', { name: 'Walk dog' })).toBeTruthy();
});

test('completes a task', async () => {
  const user = userEvent.setup();
  render(<App />);
  await logIn(user);
  await user.click(screen.getByRole('checkbox', { name: 'Buy milk' }));
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Buy milk' }).checked).toBe(true));
  expect(db.patches).toEqual([{ status: 'done' }]);
});

test('shows an error the user can read', async () => {
  const user = userEvent.setup();
  render(<App />);
  await logIn(user);
  await user.type(screen.getByRole('textbox', { name: /new task/i }), 'fail');
  await user.click(screen.getByRole('button', { name: /^add$/i }));
  expect((await screen.findByRole('alert')).textContent).toContain('Could not save');
});
