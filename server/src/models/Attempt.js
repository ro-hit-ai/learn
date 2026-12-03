import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment', required: true },
  answers: [{ _id: false, key: String, answer: mongoose.Schema.Types.Mixed, correct: Boolean }],
  score: Number, // percent 0-100
  passed: Boolean,
  weakTags: [String],
  takenAt: { type: Date, default: Date.now },
});
attemptSchema.index({ userId: 1, assessmentId: 1 });

export const Attempt = mongoose.model('Attempt', attemptSchema);
