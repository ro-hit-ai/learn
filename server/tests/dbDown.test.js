import request from 'supertest';
import { createApp } from '../src/app.js';

// No database connection in this file: the API must answer fast with a clear 503.
const app = createApp();

test('health still answers and reports the database as down', async () => {
  const res = await request(app).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body.db).toBe('down');
});

test('login answers 503 DB_UNAVAILABLE right away instead of hanging', async () => {
  const started = Date.now();
  const res = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'password123' });
  expect(res.status).toBe(503);
  expect(res.body.error.code).toBe('DB_UNAVAILABLE');
  expect(Date.now() - started).toBeLessThan(1000);
});
