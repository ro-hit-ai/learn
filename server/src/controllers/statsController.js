import { Attempt, DayPlan, Lesson, Module, Progress, ReviewItem, Submission } from '../models/index.js';
import { getModuleState } from '../services/unlock.js';
import { dayKey, daysBetween, parseTz } from '../services/dates.js';
import { TRACKS } from '../services/tracks.js';

// Streak = consecutive days with any activity, ending today (or yesterday if nothing yet today).
export function computeStreak(activityDates, tz, now = new Date()) {
  const days = new Set(activityDates.map((d) => dayKey(d, tz)));
  const today = dayKey(now, tz);
  let cursor = days.has(today) ? today : dayKey(new Date(now.getTime() - 864e5), tz);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = dayKey(new Date(Date.parse(cursor) - 864e5), 0);
  }
  return streak;
}

export async function getStats(req, res) {
  const tz = parseTz(req.query.tz);
  const userId = req.userId;
  // With ?track=, lessons, hours and modules count only that track. Streak and active days are overall.
  const track = TRACKS.includes(req.query.track) ? req.query.track : null;

  const [progress, submissions, attempts, reviewDue, modules] = await Promise.all([
    Progress.find({ userId }).select('updatedAt status lessonId testedOut').lean(),
    Submission.find({ userId }).select('createdAt').lean(),
    Attempt.find({ userId }).select('takenAt passed').lean(),
    ReviewItem.countDocuments({ userId, dueAt: { $lte: new Date() } }),
    Module.find(track ? { track } : {}).sort('order').lean(),
  ]);

  const activity = [
    ...progress.map((p) => p.updatedAt),
    ...submissions.map((s) => s.createdAt),
    ...attempts.map((a) => a.takenAt),
  ].filter(Boolean);

  // Only lessons of the chosen track (all lessons when no track is given), plus the lessons its plan
  // borrows from other tracks (the AI plan's Terminal and Git lessons), so time spent there counts too.
  const planDays = track ? await DayPlan.find({ track }).select('lessonSlugs').lean() : [];
  const borrowed = [...new Set(planDays.flatMap((d) => d.lessonSlugs))];
  const ownLessons = { moduleId: { $in: modules.map((m) => m._id) } };
  const scopedLessons = await Lesson.find(borrowed.length ? { $or: [ownLessons, { slug: { $in: borrowed } }] } : ownLessons)
    .select('_id').lean();
  const inScope = new Set(scopedLessons.map((l) => String(l._id)));
  const scoped = progress.filter((p) => inScope.has(String(p.lessonId)));
  const completedIds = scoped.filter((p) => p.status === 'complete').map((p) => p.lessonId);
  // Lessons you tested out of count as complete, but not as time studied.
  const studiedIds = scoped.filter((p) => p.status === 'complete' && !p.testedOut).map((p) => p.lessonId);
  const completedLessons = await Lesson.find({ _id: { $in: studiedIds } }).select('estMinutes').lean();
  const minutes = completedLessons.reduce((sum, l) => sum + (l.estMinutes ?? 0), 0);

  const states = await Promise.all(modules.map((m) => getModuleState(userId, m)));
  const activeDays = new Set(activity.map((d) => dayKey(d, tz))).size;

  res.json({
    track,
    streak: computeStreak(activity, tz),
    activeDays,
    hoursStudied: Math.round((minutes / 60) * 10) / 10,
    lessonsCompleted: completedIds.length,
    assessmentsPassed: attempts.filter((a) => a.passed).length,
    reviewDue,
    modules: states.map((s) => ({
      slug: s.module.slug,
      title: s.module.title,
      percent: s.percent,
      lessonCount: s.lessonCount,
      completedCount: s.completedCount,
    })),
    daysSinceStart: activity.length ? daysBetween(dayKey(new Date(Math.min(...activity.map((d) => +new Date(d)))), tz), dayKey(new Date(), tz)) + 1 : 0,
  });
}
