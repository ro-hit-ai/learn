import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedContent } from '../src/seed/seedContent.js';
import { Attempt, Assessment } from '../src/models/index.js';

let mongod;
let app;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedContent(undefined, () => {});
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

async function newUser(email = `u${Date.now()}${Math.random()}@test.dev`) {
  const agent = request.agent(app); // keeps the auth cookie between requests
  const res = await agent.post('/api/auth/register').send({ name: 'Test', email, password: 'password123' });
  expect(res.status).toBe(201);
  return agent;
}

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health');
  expect(res.status).toBe(200);
  expect(res.body.status).toBe('ok');
});

test('protected routes need a login, with the standard error shape', async () => {
  const res = await request(app).get('/api/modules');
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('UNAUTHENTICATED');
});

test('register validates input', async () => {
  const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: '1' });
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
});

test('login, me and logout', async () => {
  const email = 'login@test.dev';
  await newUser(email);
  const agent = request.agent(app);
  expect((await agent.post('/api/auth/login').send({ email, password: 'wrong-pass' })).status).toBe(401);
  const login = await agent.post('/api/auth/login').send({ email, password: 'password123' });
  expect(login.status).toBe(200);
  expect(login.body.user.passwordHash).toBeUndefined();
  expect((await agent.get('/api/auth/me')).body.user.email).toBe(email);
  await agent.post('/api/auth/logout');
  expect((await agent.get('/api/auth/me')).status).toBe(401);
});

test('GET /api/modules returns seeded modules with completion', async () => {
  const agent = await newUser();
  const res = await agent.get('/api/modules');
  expect(res.status).toBe(200);
  expect(res.body.modules.map((m) => m.slug)).toEqual(['web-foundations', 'javascript', 'react', 'backend', 'fullstack']);
  expect(res.body.modules[0]).toHaveProperty('percent', 0);
});

test('lesson hides the solution until the assignment is submitted', async () => {
  const agent = await newUser();
  const before = await agent.get('/api/lessons/use-state');
  expect(before.status).toBe(200);
  expect(before.body.lesson.assignment.solutionMd).toBeUndefined();
  expect(before.body.lesson.assignment.answer).toBeUndefined();

  const submit = await agent.post('/api/lessons/use-state/submit').send({ answerText: '1' });
  expect(submit.status).toBe(201);
  expect(submit.body.submission.passed).toBe(true);
  expect(submit.body.assignment.solutionMd).toBeTruthy();

  const after = await agent.get('/api/lessons/use-state');
  expect(after.body.lesson.assignment.solutionMd).toBeTruthy();
});

test('topic assessment is locked until lessons are complete, then grades and builds the review queue', async () => {
  const agent = await newUser();
  const a = await Assessment.findOne({ slug: 'react-hooks' }).lean();

  expect((await agent.get(`/api/assessments/${a._id}`)).status).toBe(403);

  await agent.patch('/api/lessons/use-state/progress').send({ theoryRead: true, practiceRun: true });
  const sub = await agent.post('/api/lessons/use-state/submit').send({ answerText: '1' });
  expect(sub.body.progress.status).toBe('complete');

  const get = await agent.get(`/api/assessments/${a._id}`);
  expect(get.status).toBe(200);
  for (const q of get.body.assessment.questions) {
    expect(q.answer).toBeUndefined();
    expect(q.explanation).toBeUndefined();
  }

  // Everything wrong except q1 -> fail with weak tags
  const attempt = await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: { q1: 1, q2: '3' } });
  expect(attempt.status).toBe(201);
  expect(attempt.body.attempt.passed).toBe(false);
  expect(attempt.body.attempt.weakTags).toEqual(expect.arrayContaining(['state-updates', 'immutability']));
  expect(attempt.body.weakLessons[0].slug).toBe('use-state');

  // Retake blocked for an hour
  const retake = await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: {} });
  expect(retake.status).toBe(429);
  expect(retake.body.error.code).toBe('RETAKE_COOLDOWN');

  // Review items are not due yet (2 days)
  const review = await agent.get('/api/review');
  expect(review.body.due).toHaveLength(0);
  expect(review.body.upcoming.length).toBeGreaterThan(0);

  // Pretend an hour passed, then pass with all correct answers
  await Attempt.updateMany({}, { $set: { takenAt: new Date(Date.now() - 2 * 3600_000) } });
  const pass = await agent
    .post(`/api/assessments/${a._id}/attempt`)
    .send({ answers: { q1: 1, q2: '1', q3: 'c => c + 1', q4: [0, 2], q5: 2, q6: 'undefined' } });
  expect(pass.body.attempt.score).toBe(100);
  expect(pass.body.attempt.passed).toBe(true);

  // Module test is now unlocked
  const mod = await agent.get('/api/modules/react');
  expect(mod.body.moduleTest.unlocked).toBe(true);
});

test('local-lab: ticking every step marks practice as run', async () => {
  const agent = await newUser();
  const res = await agent.patch('/api/lessons/express-routing/progress').send({ stepsDone: [0, 1, 2, 3, 4, 5, 6, 7] });
  expect(res.body.progress.practiceRun).toBe(true);
  expect(res.body.progress.status).toBe('in_progress');
});

test('plan returns 30 days and saves checklist ticks', async () => {
  const agent = await newUser();
  const plan = await agent.get('/api/plan?tz=-330');
  expect(plan.body.days).toHaveLength(30);
  expect(plan.body.today).toBe(1);
  const tick = await agent.patch('/api/plan/1').send({ checked: [0, 1, 2, 3, 99] });
  expect(tick.body.checked).toEqual([0, 1, 2, 3]);
  const again = await agent.get('/api/plan');
  expect(again.body.days[0].status).toBe('done');
});

test('unknown routes return 404 in the standard shape', async () => {
  const res = await request(app).get('/api/nope');
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('NOT_FOUND');
});
