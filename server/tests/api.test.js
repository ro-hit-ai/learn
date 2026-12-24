import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedContent } from '../src/seed/seedContent.js';
import { resetPassword } from '../src/services/password.js';
import { Attempt, Assessment, Lesson, Progress, User } from '../src/models/index.js';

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
  expect(res.body.error.details.fields).toMatchObject({
    name: 'Name is required',
    email: 'Enter a valid email',
    password: 'Password must be at least 8 characters',
  });
});

test('registering the same email twice points at the email field', async () => {
  await newUser('twice@test.dev');
  const res = await request(app).post('/api/auth/register').send({ name: 'X', email: 'Twice@Test.dev ', password: 'password123' });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('EMAIL_TAKEN');
  expect(res.body.error.details.fields.email).toBeTruthy();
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
  const core = res.body.modules.filter((m) => m.track === 'core');
  expect(core.map((m) => m.slug)).toEqual(['web-foundations', 'javascript', 'react', 'backend', 'fullstack', 'additional']);
  // Senior Web modules come after the core ones and are labelled; the AI track comes last.
  const senior = res.body.modules.slice(core.length).filter((m) => m.track !== 'ai');
  expect(senior.every((m) => m.track === 'senior')).toBe(true);
  expect(senior.map((m) => m.slug)).toContain('senior-js');
  const ai = res.body.modules.filter((m) => m.track === 'ai');
  expect(ai.map((m) => m.slug)).toEqual(['ai-python', 'ai-python-apis', 'ai-llm', 'ai-rag', 'ai-agents', 'ai-production', 'ai-projects', 'ai-ml', 'ai-interview', 'ai-advanced', 'ai-work', 'ai-avatar']);
  expect(res.body.modules.slice(-ai.length)).toEqual(ai);
  expect(res.body.modules[0]).toHaveProperty('percent', 0);
});

test('local lab steps carry their PowerShell and CMD commands', async () => {
  const agent = await newUser();
  const { steps } = (await agent.get('/api/lessons/terminal-basics')).body.lesson.practice;
  expect(steps[1]).toMatchObject({ command: 'ls -la', powershell: 'ls -Force', cmd: 'dir /a' });
});

test('lesson returns its optional study buddy tip and next step', async () => {
  const agent = await newUser();
  const withTip = (await agent.get('/api/lessons/terminal-basics')).body.lesson;
  expect(withTip.teacherTip).toEqual(expect.any(String));
  expect(withTip.nextStep).toEqual(expect.any(String));

  const withoutTip = (await agent.get('/api/lessons/use-state')).body.lesson;
  expect(withoutTip.teacherTip).toBeNull();
  expect(withoutTip.nextStep).toBeNull();
});

test('lessons marked "can review later" say so on the lesson and in the module list', async () => {
  const agent = await newUser();
  expect((await agent.get('/api/lessons/redux-toolkit-basics')).body.lesson.canReviewLater).toBe(true);
  expect((await agent.get('/api/lessons/terminal-basics')).body.lesson.canReviewLater).toBe(false);
  const lessons = (await agent.get('/api/modules/react')).body.topics.flatMap((t) => t.lessons);
  expect(lessons.find((l) => l.slug === 'redux-toolkit-basics').canReviewLater).toBe(true);
});

test('a learner can mark a lesson "review later" without starting it', async () => {
  const agent = await newUser();
  const url = '/api/lessons/redux-toolkit-basics';
  expect((await agent.put(`${url}/review-later`).send({ reviewLater: 'yes' })).status).toBe(400);
  expect((await agent.put(`${url}/review-later`).send({ reviewLater: true })).status).toBe(200);

  const marked = (await agent.get(url)).body;
  expect(marked.reviewLater).toBe(true);
  expect(marked.progress.status).toBe('not_started');
  const inModule = async () => (await agent.get('/api/modules/react')).body.topics.flatMap((t) => t.lessons).find((l) => l.slug === 'redux-toolkit-basics');
  expect((await inModule()).reviewLater).toBe(true);

  const other = await newUser();
  expect((await other.get(url)).body.reviewLater).toBe(false);

  await agent.put(`${url}/review-later`).send({ reviewLater: false });
  expect((await inModule()).reviewLater).toBe(false);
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

test('completing a topic: assessment grades, cooldown, review queue, module test lock', async () => {
  const agent = await newUser();
  const a = await Assessment.findOne({ slug: 'react-hooks' }).lean();

  // Open from the start (placement rule).
  expect((await agent.get(`/api/assessments/${a._id}`)).status).toBe(200);

  // Complete every lesson in the topic (however many there are) through the API.
  const mod0 = await agent.get('/api/modules/react');
  const hookLessons = mod0.body.topics.find((t) => t.slug === 'hooks').lessons;
  for (const { slug } of hookLessons) {
    const { lesson } = (await agent.get(`/api/lessons/${slug}`)).body;
    await agent.patch(`/api/lessons/${slug}/progress`).send({
      theoryRead: true,
      practiceRun: true,
      stepsDone: (lesson.practice.steps ?? []).map((_, i) => i),
    });
    const type = lesson.assignment.type;
    const body = type === 'code' ? { code: '// done' } : { answerText: type === 'mcq' ? '1' : 'A long enough written answer.' };
    const sub = await agent.post(`/api/lessons/${slug}/submit`).send(body);
    expect(sub.body.progress.status).toBe('complete');
  }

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
  expect(attempt.body.weakLessons.map((l) => l.slug)).toContain('use-state');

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
  const right = Object.fromEntries(
    a.questions.map((q) => [q.key, q.type === 'short' ? [].concat(q.answer)[0] : q.answer]),
  );
  const pass = await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: right });
  expect(pass.body.attempt.score).toBe(100);
  expect(pass.body.attempt.passed).toBe(true);

  // The module test stays locked until every topic assessment in the module is passed.
  const mod = await agent.get('/api/modules/react');
  expect(mod.body.moduleTest.unlocked).toBe(false);
  const { _id: userId } = (await agent.get('/api/auth/me')).body.user;
  const others = mod.body.topics.map((t) => t.assessment).filter((x) => x.id !== String(a._id));
  await Attempt.insertMany(others.map((x) => ({ userId, assessmentId: x.id, score: 100, passed: true })));
  expect((await agent.get('/api/modules/react')).body.moduleTest.unlocked).toBe(true);
});

const rightAnswers = (a, count = a.questions.length) =>
  Object.fromEntries(a.questions.slice(0, count).map((q) => [q.key, q.type === 'short' ? [].concat(q.answer)[0] : q.answer]));
const topicOf = async (agent, moduleSlug, topicSlug) =>
  (await agent.get(`/api/modules/${moduleSlug}`)).body.topics.find((t) => t.slug === topicSlug);

test('test out: a 70%+ score on a topic assessment completes its lessons, without any reading', async () => {
  const agent = await newUser();
  const a = await Assessment.findOne({ slug: 'react-hooks' }).lean();
  const before = await topicOf(agent, 'react', 'hooks');
  expect(before.assessment.unlocked).toBe(true);
  expect(before.lessons.every((l) => l.status === 'not_started')).toBe(true);

  // The fewest right answers that still reach 70%.
  const enough = a.questions.findIndex((_, i) => Math.round(((i + 1) / a.questions.length) * 100) >= 70) + 1;
  const res = await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: rightAnswers(a, enough) });
  expect(res.status).toBe(201);
  expect(res.body.attempt.score).toBeGreaterThanOrEqual(70);

  const after = await topicOf(agent, 'react', 'hooks');
  expect(after.lessons.every((l) => l.status === 'complete' && l.testedOut)).toBe(true);
  // Other topics are untouched, and the module test still needs every topic assessment.
  const mod = (await agent.get('/api/modules/react')).body;
  expect(mod.completedCount).toBe(after.lessons.length);
  expect(mod.moduleTest.unlocked).toBe(false);

  // Later activity on a tested-out lesson does not undo it, and it is not counted as study time.
  const patch = await agent.patch(`/api/lessons/${after.lessons[0].slug}/progress`).send({ notes: 'read later' });
  expect(patch.body.progress).toMatchObject({ status: 'complete', testedOut: true, theoryRead: false });
  const stats = (await agent.get('/api/stats')).body;
  expect(stats.lessonsCompleted).toBe(after.lessons.length);
  expect(stats.hoursStudied).toBe(0);
});

test('test out: a score under 70% completes nothing and the one hour cooldown still applies', async () => {
  const agent = await newUser();
  const a = await Assessment.findOne({ slug: 'react-hooks' }).lean();
  const tooFew = a.questions.findIndex((_, i) => Math.round(((i + 1) / a.questions.length) * 100) >= 70);
  const res = await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: rightAnswers(a, tooFew) });
  expect(res.body.attempt.score).toBeLessThan(70);

  const topic = await topicOf(agent, 'react', 'hooks');
  expect(topic.lessons.every((l) => l.status === 'not_started')).toBe(true);
  expect(topic.assessment.retakeAt).toBeTruthy();
  const again = await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: rightAnswers(a) });
  expect(again.status).toBe(429);
  expect(again.body.error.code).toBe('RETAKE_COOLDOWN');
});

test('the module test stays locked until the topic assessments are passed', async () => {
  const agent = await newUser();
  const { moduleTest } = (await agent.get('/api/modules/react')).body;
  expect((await agent.get(`/api/assessments/${moduleTest.id}`)).status).toBe(403);
});

test('local-lab: ticking every step marks practice as run', async () => {
  const agent = await newUser();
  const { lesson } = (await agent.get('/api/lessons/express-routing')).body;
  const all = lesson.practice.steps.map((_, i) => i);
  const partial = await agent.patch('/api/lessons/express-routing/progress').send({ stepsDone: all.slice(0, -1) });
  expect(partial.body.progress.practiceRun).toBe(false);
  const res = await agent.patch('/api/lessons/express-routing/progress').send({ stepsDone: all });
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

test('each track has its own plan, start day and checklist ticks', async () => {
  const agent = await newUser();
  const ai = (await agent.get('/api/plan?track=ai&tz=-330')).body;
  expect(ai.track).toBe('ai');
  expect(ai.length).toBe(ai.days.length);
  expect(ai.days.length).toBeGreaterThan(30);
  expect(ai.today).toBe(1);
  // Every lesson in the AI plan is written.
  expect(ai.days.flatMap((d) => d.lessons).filter((l) => !l.available).map((l) => l.slug)).toEqual([]);
  // A lesson that is in the plan but not in the database is still listed, and marked unavailable.
  const gone = await Lesson.findOneAndDelete({ slug: 'aiint-concepts' }).lean();
  try {
    const plan = (await agent.get('/api/plan?track=ai')).body;
    expect(plan.days.flatMap((d) => d.lessons).filter((l) => !l.available).map((l) => l.slug)).toEqual(['aiint-concepts']);
  } finally {
    await Lesson.collection.insertOne(gone);
  }

  // Ticking AI day 1 doesn't tick Web day 1, and the reverse.
  await agent.patch('/api/plan/1?track=ai').send({ checked: [0, 1] });
  expect((await agent.get('/api/plan?track=ai')).body.days[0].checked).toEqual([0, 1]);
  expect((await agent.get('/api/plan?track=core')).body.days[0].checked).toEqual([]);
  // No track means the Web plan, as before tracks existed.
  expect((await agent.get('/api/plan')).body.days).toHaveLength(30);

  // Senior Web has no day plan.
  const senior = (await agent.get('/api/plan?track=senior')).body;
  expect(senior).toMatchObject({ track: 'senior', today: null, length: 0, days: [] });
  expect((await agent.patch('/api/plan/1?track=senior').send({ checked: [0] })).status).toBe(404);
});

test('stats can be limited to one track', async () => {
  const agent = await newUser();
  const a = await Assessment.findOne({ slug: 'react-hooks' }).lean();
  await agent.post(`/api/assessments/${a._id}/attempt`).send({ answers: rightAnswers(a) });
  const all = (await agent.get('/api/stats')).body;
  const web = (await agent.get('/api/stats?track=core')).body;
  const ai = (await agent.get('/api/stats?track=ai')).body;
  expect(all.lessonsCompleted).toBeGreaterThan(0);
  expect(web.lessonsCompleted).toBe(all.lessonsCompleted);
  expect(ai.lessonsCompleted).toBe(0);
  expect(ai.modules.every((m) => m.slug.startsWith('ai-'))).toBe(true);
  // The streak is about you, not a track.
  expect(ai.streak).toBe(all.streak);
});

test("a lesson the AI plan borrows: Previous/Next follow the plan, and it counts in AI stats", async () => {
  const email = `borrow${Date.now()}@test.dev`;
  const agent = await newUser(email);
  const ai = (await agent.get('/api/lessons/sdb-sql-indexes?track=ai')).body;
  expect(ai.module.track).toBe('senior');
  expect([ai.prev?.slug, ai.next?.slug]).toEqual(['sdb-joins', 'pyb-sql-python']);
  // The AI plan starts with Python, not with the Web course's Terminal and Git lessons.
  expect((await agent.get('/api/lessons/py-setup-venv?track=ai')).body.prev).toBeNull();

  // On its own track, or with no track, the module order is used as before.
  const own = (await agent.get('/api/lessons/sdb-sql-indexes?track=senior')).body;
  expect(own.next?.slug).not.toBe('pyb-sql-python');
  expect((await agent.get('/api/lessons/sdb-sql-indexes')).body.next).toEqual(own.next);
  // An AI lesson keeps its module order.
  expect((await agent.get('/api/lessons/py-values-types?track=ai')).body.prev.slug).toBe('py-setup-venv');

  // Finishing it counts towards the AI track's stats.
  const user = await User.findOne({ email }).lean();
  const lesson = await Lesson.findOne({ slug: 'sdb-joins' }).lean();
  await Progress.create({ userId: user._id, lessonId: lesson._id, status: 'complete' });
  expect((await agent.get('/api/stats?track=ai')).body.lessonsCompleted).toBe(1);
});

test('unknown routes return 404 in the standard shape', async () => {
  const res = await request(app).get('/api/nope');
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('NOT_FOUND');
});

test('reset-password: the new password works and the old one stops working', async () => {
  const email = 'forgot@test.dev';
  await newUser(email);
  await expect(resetPassword('nobody@test.dev', 'brand-new-pass')).rejects.toThrow('not found');
  await expect(resetPassword(email, 'short')).rejects.toThrow('at least 8');
  await resetPassword(' Forgot@Test.dev ', 'brand-new-pass');
  expect((await request(app).post('/api/auth/login').send({ email, password: 'password123' })).status).toBe(401);
  expect((await request(app).post('/api/auth/login').send({ email, password: 'brand-new-pass' })).status).toBe(200);
});
