import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lessonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true },
    code: String,
    testResults: mongoose.Schema.Types.Mixed,
    passed: Boolean,
    answerText: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
submissionSchema.index({ userId: 1, lessonId: 1, createdAt: -1 });

export const Submission = mongoose.model('Submission', submissionSchema);
