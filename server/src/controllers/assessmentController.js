import mongoose from 'mongoose';
import { z } from 'zod';
import { Assessment, Attempt, Lesson, ReviewItem } from '../models/index.js';
import { AppError, notFound } from '../errors.js';
import { getAssessmentAccess } from '../services/unlock.js';
import { gradeQuestions, publicQuestion } from '../services/scoring.js';
import { addDays } from '../services/dates.js';
import { earnsPlacement, testOutOfTopic } from '../services/placement.js';

export const attemptSchema = z.object({
  answers: z.record(z.string(), z.union([z.string().max(5000), z.number(), z.array(z.number())])),
});

const REVIEW_AFTER_DAYS = 2;

async function findAssessment(id) {
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };
  const a = await Assessment.findOne(query).lean();
  if (!a) throw notFound('Assessment');
  return a;
}

async function requireUnlocked(userId, assessment) {
  const access = await getAssessmentAccess(userId, assessment);
  if (!access?.unlocked) {
    const why =
      assessment.scope === 'topic'
        ? 'This topic has no lessons yet'
        : 'Pass every topic assessment in this module first';
    throw new AppError(403, 'LOCKED', why);
  }
  return access;
}

async function weakLessonsFor(tags) {
  if (!tags.length) return [];
  const lessons = await Lesson.find({ tags: { $in: tags } }).select('slug title tags').lean();
  return lessons.map((l) => ({ slug: l.slug, title: l.title, tags: l.tags.filter((t) => tags.includes(t)) }));
}

async function attemptDetail(attempt, assessment) {
  const byKey = new Map(attempt.answers.map((a) => [a.key, a]));
  return {
    attempt: {
      id: attempt._id,
      score: attempt.score,
      passed: attempt.passed,
      weakTags: attempt.weakTags,
      takenAt: attempt.takenAt,
    },
    assessment: { id: assessment._id, title: assessment.title, passMark: assessment.passMark, scope: assessment.scope },
    results: assessment.questions.map((q) => ({
      ...publicQuestion(q),
      tag: q.tag,
      yourAnswer: byKey.get(q.key)?.answer ?? null,
      correct: Boolean(byKey.get(q.key)?.correct),
      answer: q.answer,
      explanation: q.explanation,
    })),
    weakLessons: await weakLessonsFor(attempt.weakTags),
  };
}

export async function getAssessment(req, res) {
  const a = await findAssessment(req.params.id);
  const access = await requireUnlocked(req.userId, a);
  res.json({
    assessment: {
      id: a._id,
      slug: a.slug,
      title: a.title,
      scope: a.scope,
      passMark: a.passMark,
      timeLimitMin: a.timeLimitMin ?? null,
      // Never send answers or explanations before an attempt.
      questions: a.questions.map(publicQuestion),
    },
    access,
  });
}

export async function submitAttempt(req, res) {
  const a = await findAssessment(req.params.id);
  const access = await requireUnlocked(req.userId, a);
  if (access.retakeAt) {
    throw new AppError(429, 'RETAKE_COOLDOWN', 'You can retake this 1 hour after a failed attempt', {
      retakeAt: access.retakeAt,
    });
  }

  const graded = gradeQuestions(a.questions, req.body.answers, a.passMark);
  const attempt = await Attempt.create({
    userId: req.userId,
    assessmentId: a._id,
    answers: graded.results,
    score: graded.score,
    passed: graded.passed,
    weakTags: graded.weakTags,
  });

  if (earnsPlacement(a, graded.score)) await testOutOfTopic(req.userId, a.refId);

  // Simple spaced repetition: each weak tag is re-quizzed in 2 days.
  for (const tag of graded.weakTags) {
    const lessons = await Lesson.find({ tags: tag }).select('_id').lean();
    await ReviewItem.findOneAndUpdate(
      { userId: req.userId, tag },
      { $set: { dueAt: addDays(new Date(), REVIEW_AFTER_DAYS), lastResult: 'fail', lessonIds: lessons.map((l) => l._id) } },
      { upsert: true },
    );
  }

  res.status(201).json(await attemptDetail(attempt.toObject(), a));
}

export async function listAttempts(req, res) {
  const a = await findAssessment(req.params.id);
  const attempts = await Attempt.find({ userId: req.userId, assessmentId: a._id }).sort('-takenAt').lean();
  res.json({
    attempts: attempts.map((x) => ({ id: x._id, score: x.score, passed: x.passed, weakTags: x.weakTags, takenAt: x.takenAt })),
  });
}

export async function getAttempt(req, res) {
  const a = await findAssessment(req.params.id);
  const attempt = await Attempt.findOne({ _id: req.params.attemptId, userId: req.userId, assessmentId: a._id }).lean();
  if (!attempt) throw notFound('Attempt');
  const access = await getAssessmentAccess(req.userId, a);
  res.json({ ...(await attemptDetail(attempt, a)), retakeAt: access?.retakeAt ?? null });
}
