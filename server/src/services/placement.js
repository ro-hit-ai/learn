import { Lesson } from '../models/index.js';
import { applyStatus, getOrCreateProgress } from './progress.js';

// Placement rule: a topic assessment can be taken at any time, and a score of 70% or more
// marks the topic's lessons complete.
export const PLACEMENT_SCORE = 70;

export const earnsPlacement = (assessment, score) => assessment.scope === 'topic' && score >= PLACEMENT_SCORE;

export async function testOutOfTopic(userId, topicId) {
  const lessons = await Lesson.find({ topicId }).select('_id').lean();
  for (const lesson of lessons) {
    const p = await getOrCreateProgress(userId, lesson._id);
    if (p.status === 'complete') continue; // finished the normal way: leave it alone
    p.testedOut = true;
    applyStatus(p);
    await p.save();
  }
}
