import { Topic, Lesson, Assessment, Progress, Attempt, Module, User } from '../models/index.js';

const same = (a, b) => String(a) === String(b);
export const RETAKE_COOLDOWN_MS = 60 * 60 * 1000;

function summarizeAssessment(a, unlocked, attempts) {
  const mine = attempts.filter((x) => same(x.assessmentId, a._id));
  const last = mine[0];
  const retakeAt =
    last && !last.passed ? new Date(new Date(last.takenAt).getTime() + RETAKE_COOLDOWN_MS) : null;
  return {
    id: a._id,
    slug: a.slug,
    title: a.title,
    scope: a.scope,
    passMark: a.passMark,
    timeLimitMin: a.timeLimitMin ?? null,
    questionCount: a.questions.length,
    unlocked,
    passed: mine.some((x) => x.passed),
    bestScore: mine.length ? Math.max(...mine.map((x) => x.score)) : null,
    attempts: mine.length,
    retakeAt: retakeAt && retakeAt > new Date() ? retakeAt : null,
  };
}

// Everything the module page needs: topics, lessons with status, and lock state.
export async function getModuleState(userId, mod) {
  const topics = await Topic.find({ moduleId: mod._id }).sort('order').lean();
  const lessons = await Lesson.find({ moduleId: mod._id })
    .select('slug title order estMinutes topicId practice.mode canReviewLater')
    .sort('order')
    .lean();
  const assessments = await Assessment.find({
    $or: [
      { scope: 'topic', refId: { $in: topics.map((t) => t._id) } },
      { scope: 'module', refId: mod._id },
    ],
  }).lean();
  const progress = await Progress.find({ userId, lessonId: { $in: lessons.map((l) => l._id) } })
    .select('lessonId status testedOut')
    .lean();
  const attempts = await Attempt.find({ userId, assessmentId: { $in: assessments.map((a) => a._id) } })
    .select('assessmentId score passed takenAt')
    .sort('-takenAt')
    .lean();

  const user = await User.findById(userId).select('reviewLater').lean();
  const marked = new Set((user?.reviewLater ?? []).map(String));

  const progressOf = (lessonId) => progress.find((p) => same(p.lessonId, lessonId));

  const topicsOut = topics.map((t) => {
    const topicLessons = lessons
      .filter((l) => same(l.topicId, t._id))
      .map((l) => ({ id: l._id, slug: l.slug, title: l.title, estMinutes: l.estMinutes, canReviewLater: Boolean(l.canReviewLater), reviewLater: marked.has(String(l._id)), mode: l.practice?.mode, status: progressOf(l._id)?.status ?? 'not_started', testedOut: Boolean(progressOf(l._id)?.testedOut) }));
    const a = assessments.find((x) => x.scope === 'topic' && same(x.refId, t._id));
    return {
      id: t._id,
      slug: t.slug,
      title: t.title,
      summary: t.summary,
      lessons: topicLessons,
      // Placement rule: a topic assessment is open at any time (if the topic has lessons).
      assessment: a ? summarizeAssessment(a, topicLessons.length > 0, attempts) : null,
    };
  });

  const topicAssessments = topicsOut.map((t) => t.assessment).filter(Boolean);
  const mt = assessments.find((x) => x.scope === 'module');
  const moduleTest = mt
    ? summarizeAssessment(mt, topicAssessments.length > 0 && topicAssessments.every((a) => a.passed), attempts)
    : null;

  const completedCount = progress.filter((p) => p.status === 'complete').length;
  return {
    module: {
      id: mod._id,
      slug: mod.slug,
      title: mod.title,
      order: mod.order,
      summary: mod.summary,
      estimatedHours: mod.estimatedHours,
      track: mod.track ?? 'core',
      projectBrief: mod.projectBrief,
    },
    topics: topicsOut,
    moduleTest,
    lessonCount: lessons.length,
    completedCount,
    percent: lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0,
  };
}

// Lock state for one assessment (reuses the module state so the rules live in one place).
export async function getAssessmentAccess(userId, assessment) {
  const moduleId =
    assessment.scope === 'module'
      ? assessment.refId
      : (await Topic.findById(assessment.refId).select('moduleId').lean())?.moduleId;
  const mod = await Module.findById(moduleId).lean();
  if (!mod) return null;
  const state = await getModuleState(userId, mod);
  if (assessment.scope === 'module') return state.moduleTest;
  return state.topics.find((t) => t.assessment && same(t.assessment.id, assessment._id))?.assessment ?? null;
}
