import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lessonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
    status: { type: String, enum: ['not_started', 'in_progress', 'complete'], default: 'not_started' },
    theoryRead: { type: Boolean, default: false },
    practiceRun: { type: Boolean, default: false },
    assignmentSubmitted: { type: Boolean, default: false },
    testedOut: { type: Boolean, default: false }, // completed by passing the topic assessment
    savedCode: [{ _id: false, path: String, code: String }],
    stepsDone: [Number], // local-lab steps that are ticked
    notes: { type: String, default: '' },
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true },
);
progressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export const Progress = mongoose.model('Progress', progressSchema);
