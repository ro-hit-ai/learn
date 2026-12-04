import { Progress } from '../models/index.js';

// A lesson is complete when theory is read, practice was run and the assignment was submitted,
// or when the learner tested out of its topic.
export function computeStatus(p) {
  if (p.testedOut) return 'complete';
  if (p.theoryRead && p.practiceRun && p.assignmentSubmitted) return 'complete';
  const touched =
    p.theoryRead || p.practiceRun || p.assignmentSubmitted ||
    p.savedCode?.length > 0 || Boolean(p.notes) || p.stepsDone?.length > 0;
  return touched ? 'in_progress' : 'not_started';
}

export function applyStatus(p) {
  const status = computeStatus(p);
  if (status !== 'not_started' && !p.startedAt) p.startedAt = new Date();
  if (status === 'complete' && !p.completedAt) p.completedAt = new Date();
  p.status = status;
}

// Atomic find-or-create, so two requests at once cannot create two progress rows.
export function getOrCreateProgress(userId, lessonId) {
  return Progress.findOneAndUpdate(
    { userId, lessonId },
    { $setOnInsert: { userId, lessonId } },
    { upsert: true, returnDocument: 'after' },
  );
}

export function shapeProgress(p) {
  return {
    status: p?.status ?? 'not_started',
    theoryRead: Boolean(p?.theoryRead),
    practiceRun: Boolean(p?.practiceRun),
    assignmentSubmitted: Boolean(p?.assignmentSubmitted),
    testedOut: Boolean(p?.testedOut),
    stepsDone: p?.stepsDone ?? [],
    notes: p?.notes ?? '',
    startedAt: p?.startedAt ?? null,
    completedAt: p?.completedAt ?? null,
  };
}
