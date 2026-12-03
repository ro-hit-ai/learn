import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  order: { type: Number, required: true },
  summary: String,
  estimatedHours: Number,
  projectBrief: {
    title: String,
    description: String,
    milestones: [String],
  },
});

export const Module = mongoose.model('Module', moduleSchema);
