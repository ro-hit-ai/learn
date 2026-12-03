import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true }, // stable id from the content file, e.g. "q1"
    type: { type: String, enum: ['mcq', 'multi', 'predict-output', 'short'], required: true },
    prompt: { type: String, required: true },
    code: String,
    options: [String],
    // mcq: index, multi: [indexes], predict-output: exact text, short: accepted answers
    answer: { type: mongoose.Schema.Types.Mixed, required: true },
    explanation: String,
    tag: String,
  },
  { _id: false },
);

const assessmentSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  scope: { type: String, enum: ['topic', 'module'], required: true },
  refId: { type: mongoose.Schema.Types.ObjectId, required: true }, // Topic or Module id
  passMark: { type: Number, required: true },
  timeLimitMin: Number,
  questions: [questionSchema],
});
assessmentSchema.index({ scope: 1, refId: 1 });

export const Assessment = mongoose.model('Assessment', assessmentSchema);
