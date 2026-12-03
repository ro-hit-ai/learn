import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  order: { type: Number, required: true },
  summary: String,
  estimatedHours: Number,
  // 'core' modules belong to the 30-day plan; 'senior' ones are the long-term Senior Track.
  track: { type: String, enum: ['core', 'senior'], default: 'core' },
  projectBrief: {
    title: String,
    description: String,
    milestones: [String],
  },
});

export const Module = mongoose.model('Module', moduleSchema);
