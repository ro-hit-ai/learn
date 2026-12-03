import mongoose from 'mongoose';

const reviewItemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tag: { type: String, required: true },
  lessonIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' }],
  dueAt: { type: Date, required: true },
  lastResult: { type: String, enum: ['pass', 'fail'] },
});
reviewItemSchema.index({ userId: 1, dueAt: 1 });
reviewItemSchema.index({ userId: 1, tag: 1 }, { unique: true });

export const ReviewItem = mongoose.model('ReviewItem', reviewItemSchema);
