import { z } from 'zod';
import { DayPlan, Lesson, Progress, User } from '../models/index.js';
import { AppError, notFound } from '../errors.js';
import { dayKey, daysBetween, parseTz } from '../services/dates.js';
import { dayCheckKey, parseTrack } from '../services/tracks.js';

export const dayChecksSchema = z.object({ checked: z.array(z.number().int().min(0)).max(50) });

// Day 1 is the day the learner started the track: account creation for the Web track,
// the first visit to the plan for the others.
export function trackStart(user, track) {
  return track === 'core' ? user.createdAt : user.trackStarts?.get(track) ?? null;
}

export function currentDay(start, tz, length = 30) {
  const n = daysBetween(dayKey(start, tz), dayKey(new Date(), tz)) + 1;
  return Math.min(Math.max(n, 1), Math.max(length, 1));
}

export async function getPlan(req, res) {
  const tz = parseTz(req.query.tz);
  const track = parseTrack(req.query.track);
  const user = await User.findById(req.userId);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in');

  const days = await DayPlan.find({ track }).sort('day').lean();
  if (days.length === 0) return res.json({ track, today: null, length: 0, startedAt: null, days: [] });

  if (!trackStart(user, track)) {
    user.trackStarts.set(track, new Date());
    await user.save();
  }
  const startedAt = trackStart(user, track);
  const today = currentDay(startedAt, tz, days.length);

  const slugs = days.flatMap((d) => d.lessonSlugs);
  const lessons = await Lesson.find({ slug: { $in: slugs } }).select('slug title').lean();
  const progress = await Progress.find({ userId: req.userId, lessonId: { $in: lessons.map((l) => l._id) } })
    .select('lessonId status')
    .lean();
  const statusBySlug = new Map(
    lessons.map((l) => [l.slug, progress.find((p) => String(p.lessonId) === String(l._id))?.status ?? 'not_started']),
  );

  const out = days.map((d) => {
    const checked = user.dayChecks.get(dayCheckKey(track, d.day)) ?? [];
    const done = d.checklist.length > 0 && d.checklist.every((_, i) => checked.includes(i));
    let status = 'upcoming';
    if (done) status = 'done';
    else if (d.day === today) status = 'today';
    else if (d.day < today) status = 'behind';
    return {
      day: d.day,
      title: d.title,
      goals: d.goals,
      practiceTasks: d.practiceTasks,
      checklist: d.checklist,
      checked,
      status,
      // Lessons that are listed in the plan but not written yet are flagged as available: false.
      lessons: d.lessonSlugs.map((slug) => {
        const l = lessons.find((x) => x.slug === slug);
        return { slug, title: l?.title ?? slug, available: Boolean(l), status: statusBySlug.get(slug) ?? 'not_started' };
      }),
    };
  });

  res.json({ track, today, length: days.length, startedAt, days: out });
}

export async function updateDayChecks(req, res) {
  const day = Number(req.params.day);
  const track = parseTrack(req.query.track);
  const plan = await DayPlan.findOne({ track, day }).lean();
  if (!plan) throw notFound('Day');
  const checked = [...new Set(req.body.checked)].filter((i) => i < plan.checklist.length).sort((a, b) => a - b);
  const user = await User.findById(req.userId);
  user.dayChecks.set(dayCheckKey(track, day), checked);
  await user.save();
  res.json({ track, day, checked });
}
