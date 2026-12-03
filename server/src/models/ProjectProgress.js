import mongoose from 'mongoose';

// Not in the original data model: stores the module project page (milestones, repo, notes).
const projectProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
    milestonesDone: [Number],
    repoUrl: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true },
);
projectProgressSchema.index({ userId: 1, moduleId: 1 }, { unique: true });

export const ProjectProgress = mongoose.model('ProjectProgress', projectProgressSchema);
