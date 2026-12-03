import { z } from 'zod';
import { Assessment, Lesson, ReviewItem } from '../models/index.js';
import { notFound } from '../errors.js';
import { isCorrect, publicQuestion } from '../services/scoring.js';
import { addDays } from '../services/dates.js';

const QUESTIONS_PER_TAG = 3;

export const reviewAnswerSchema = z.object({
  answers: z.record(z.string(), z.union([z.string().max(5000), z.number(), z.array(z.number())])),
});

// Review question ids look like "<assessmentId>:<questionKey>".
async function questionsForTag(tag) {
  const assessments = await Assessment.find({ 'questions.tag': tag }).lean();
  return assessments
    .flatMap((a) => a.questions.filter((q) => q.tag === tag).map((q) => ({ ...q, id: `${a._id}:${q.key}` })))
    .slice(0, QUESTIONS_PER_TAG);
}

export async function listDue(req, res) {
  const now = new Date();
  const [due, upcoming] = await Promise.all([
    ReviewItem.find({ userId: req.userId, dueAt: { $lte: now } }).sort('dueAt').lean(),
    ReviewItem.find({ userId: req.userId, dueAt: { $gt: now } }).sort('dueAt').select('tag dueAt').lean(),
  ]);

  const items = await Promise.all(
    due.map(async (item) => {
      const [questions, lessons] = await Promise.all([
        questionsForTag(item.tag),
        Lesson.find({ _id: { $in: item.lessonIds } }).select('slug title').lean(),
      ]);
      return {
        id: item._id,
        tag: item.tag,
        dueAt: item.dueAt,
        questions: questions.map((q) => ({ id: q.id, ...publicQuestion(q) })),
        lessons: lessons.map((l) => ({ slug: l.slug, title: l.title })),
      };
    }),
  );

  res.json({ due: items, upcoming: upcoming.map((u) => ({ tag: u.tag, dueAt: u.dueAt })) });
}

export async function answerReview(req, res) {
  const item = await ReviewItem.findOne({ _id: req.params.id, userId: req.userId });
  if (!item) throw notFound('Review item');

  const questions = await questionsForTag(item.tag);
  const results = questions.map((q) => ({
    id: q.id,
    correct: isCorrect(q, req.body.answers[q.id]),
    yourAnswer: req.body.answers[q.id] ?? null,
    answer: q.answer,
    explanation: q.explanation,
  }));
  const passed = results.length > 0 && results.every((r) => r.correct);

  if (passed) {
    await item.deleteOne(); // mastered, leave the queue
  } else {
    item.lastResult = 'fail';
    item.dueAt = addDays(new Date(), 2);
    await item.save();
  }
  res.json({ passed, results, nextDueAt: passed ? null : item.dueAt });
}
