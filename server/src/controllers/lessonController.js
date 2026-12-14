import { z } from 'zod';
import { DayPlan, Lesson, Module, Topic, Progress, Submission, User } from '../models/index.js';
import { AppError, notFound } from '../errors.js';
import { applyStatus, getOrCreateProgress, shapeProgress } from '../services/progress.js';
import { toFileList, toFileMap } from '../services/files.js';
import { TRACKS } from '../services/tracks.js';

export const progressSchema = z.object({
  theoryRead: z.boolean().optional(),
  practiceRun: z.boolean().optional(),
  savedCode: z.record(z.string().max(200), z.string().max(100_000)).optional(),
  notes: z.string().max(20_000).optional(),
  stepsDone: z.array(z.number().int().min(0)).max(100).optional(),
});

export const reviewLaterSchema = z.object({ reviewLater: z.boolean() });

export const submitSchema = z.object({
  code: z.string().max(100_000).optional(),
  answerText: z.string().max(20_000).optional(),
  testResults: z
    .object({ passed: z.number().int().min(0), total: z.number().int().min(0), results: z.array(z.any()).optional() })
    .optional(),
});

async function findLesson(slug) {
  const lesson = await Lesson.findOne({ slug }).lean();
  if (!lesson) throw notFound('Lesson');
  return lesson;
}

// Lessons of the module in reading order (topic order, then lesson order).
async function neighbours(lesson) {
  const topics = await Topic.find({ moduleId: lesson.moduleId }).select('order').lean();
  const topicOrder = new Map(topics.map((t) => [String(t._id), t.order]));
  const all = await Lesson.find({ moduleId: lesson.moduleId }).select('slug title topicId order').lean();
  all.sort((a, b) => topicOrder.get(String(a.topicId)) - topicOrder.get(String(b.topicId)) || a.order - b.order);
  const i = all.findIndex((l) => l.slug === lesson.slug);
  const pick = (l) => (l ? { slug: l.slug, title: l.title } : null);
  return { prev: pick(all[i - 1]), next: pick(all[i + 1]) };
}

// A lesson borrowed by another track's plan (the AI plan reuses Terminal and Git, for example) gets its
// Previous and Next from that plan, so you never walk into the other course. Returns null if it isn't in the plan.
async function planNeighbours(lesson, track) {
  const days = await DayPlan.find({ track }).sort('day').select('lessonSlugs').lean();
  const order = [...new Set(days.flatMap((d) => d.lessonSlugs))];
  if (!order.includes(lesson.slug)) return null;
  const written = await Lesson.find({ slug: { $in: order } }).select('slug title').lean();
  const bySlug = new Map(written.map((l) => [l.slug, l]));
  const inOrder = order.filter((slug) => bySlug.has(slug));
  const i = inOrder.indexOf(lesson.slug);
  const pick = (slug) => (slug ? { slug, title: bySlug.get(slug).title } : null);
  return { prev: pick(inOrder[i - 1]), next: pick(inOrder[i + 1]) };
}

// ?track=ai: Previous/Next stay inside that track. Without it (or for the lesson's own track) the module order is used.
async function navigation(lesson, moduleTrack, track) {
  if (TRACKS.includes(track) && track !== (moduleTrack ?? 'core')) {
    const fromPlan = await planNeighbours(lesson, track);
    if (fromPlan) return fromPlan;
  }
  return neighbours(lesson);
}

function publicAssignment(assignment, revealed) {
  const { answer, solutionMd, ...rest } = assignment;
  return revealed ? { ...rest, answer, solutionMd } : rest;
}

export async function getLesson(req, res) {
  const lesson = await findLesson(req.params.slug);
  const mod = await Module.findById(lesson.moduleId).select('slug title track').lean();
  const [topic, progress, lastSubmission, nav, marked] = await Promise.all([
    Topic.findById(lesson.topicId).select('slug title').lean(),
    Progress.findOne({ userId: req.userId, lessonId: lesson._id }).lean(),
    Submission.findOne({ userId: req.userId, lessonId: lesson._id }).sort('-createdAt').lean(),
    navigation(lesson, mod?.track, req.query.track),
    User.exists({ _id: req.userId, reviewLater: lesson._id }),
  ]);

  res.json({
    lesson: {
      id: lesson._id,
      slug: lesson.slug,
      title: lesson.title,
      estMinutes: lesson.estMinutes,
      canReviewLater: Boolean(lesson.canReviewLater),
      objectives: lesson.objectives,
      theoryMd: lesson.theoryMd,
      examples: lesson.examples,
      practice: { ...lesson.practice, starterFiles: toFileMap(lesson.practice.starterFiles) },
      assignment: publicAssignment(lesson.assignment, Boolean(progress?.assignmentSubmitted)),
      tags: lesson.tags,
      resources: lesson.resources,
      teacherTip: lesson.teacherTip ?? null,
      nextStep: lesson.nextStep ?? null,
    },
    module: mod && { slug: mod.slug, title: mod.title, track: mod.track ?? 'core' },
    topic: topic && { slug: topic.slug, title: topic.title },
    progress: shapeProgress(progress),
    reviewLater: Boolean(marked),
    savedCode: progress?.savedCode?.length ? toFileMap(progress.savedCode) : null,
    lastSubmission,
    ...nav,
  });
}

export async function updateProgress(req, res) {
  const lesson = await findLesson(req.params.slug);
  const p = await getOrCreateProgress(req.userId, lesson._id);
  const { theoryRead, practiceRun, savedCode, notes, stepsDone } = req.body;

  if (theoryRead !== undefined) p.theoryRead = theoryRead;
  if (practiceRun !== undefined) p.practiceRun = practiceRun;
  if (savedCode !== undefined) p.savedCode = toFileList(savedCode);
  if (notes !== undefined) p.notes = notes;
  if (stepsDone !== undefined) {
    const stepCount = lesson.practice.steps?.length ?? 0;
    p.stepsDone = [...new Set(stepsDone)].filter((i) => i < stepCount).sort((a, b) => a - b);
    // In a Local Lab, ticking every step counts as "practice run".
    if (lesson.practice.mode === 'local-lab' && stepCount > 0 && p.stepsDone.length === stepCount) {
      p.practiceRun = true;
    }
  }
  applyStatus(p);
  await p.save();
  res.json({ progress: shapeProgress(p) });
}

export async function setReviewLater(req, res) {
  const lesson = await findLesson(req.params.slug);
  const { reviewLater } = req.body;
  await User.updateOne({ _id: req.userId }, { [reviewLater ? '$addToSet' : '$pull']: { reviewLater: lesson._id } });
  res.json({ reviewLater });
}

export async function submitAssignment(req, res) {
  const lesson = await findLesson(req.params.slug);
  const { assignment } = lesson;
  const { code, answerText, testResults } = req.body;

  let passed;
  if (assignment.type === 'code') {
    if (!code?.trim()) throw new AppError(400, 'VALIDATION_ERROR', 'code is required for this assignment');
    passed = testResults ? testResults.total > 0 && testResults.passed === testResults.total : null;
  } else if (assignment.type === 'mcq') {
    if (answerText === undefined || answerText === '') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Pick an option first');
    }
    passed = Number(answerText) === Number(assignment.answer);
  } else {
    if (!answerText || answerText.trim().length < 10) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Write at least a couple of sentences');
    }
    passed = null; // written answers are self-assessed against the rubric
  }

  const submission = await Submission.create({
    userId: req.userId,
    lessonId: lesson._id,
    code,
    answerText,
    testResults,
    passed,
  });

  const p = await getOrCreateProgress(req.userId, lesson._id);
  p.assignmentSubmitted = true;
  applyStatus(p);
  await p.save();

  res.status(201).json({
    submission,
    assignment: publicAssignment(assignment, true),
    progress: shapeProgress(p),
  });
}
