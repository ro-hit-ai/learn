import { Progress } from '../models/index.js';

// Lists every lesson note. (Searching notes is your Week 3 hand-built feature.)
export async function listNotes(req, res) {
  const rows = await Progress.find({ userId: req.userId, notes: { $nin: ['', null] } })
    .sort('-updatedAt')
    .populate({ path: 'lessonId', select: 'slug title moduleId', populate: { path: 'moduleId', select: 'slug title' } })
    .lean();

  res.json({
    notes: rows
      .filter((r) => r.lessonId)
      .map((r) => ({
        lesson: { slug: r.lessonId.slug, title: r.lessonId.title },
        module: r.lessonId.moduleId ? { slug: r.lessonId.moduleId.slug, title: r.lessonId.moduleId.title } : null,
        notes: r.notes,
        updatedAt: r.updatedAt,
      })),
  });
}
